import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { BookOpen, Ellipsis, FolderOpen, Lock, Plus } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useBrain, useBrains, useProjects, useProposals, useStatus } from "~/backend/queries";
import type { Brain, Project, RemoteCheck } from "~/backend/types";
import { OpenFolderButton } from "~/components/open-folder-button";
import { PAGE_COLUMN, PageHeader } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Disclosure } from "~/components/ui/disclosure";
import { Input } from "~/components/ui/field";
import { Menu, MenuItem } from "~/components/ui/menu";
import { Locked, Row, Skeleton } from "~/components/ui/misc";
import { copy } from "~/copy";
import { navigate } from "~/lib/router";
import { focusComposer } from "~/lib/shortcuts";

import { ChatRow } from "../chat/project-home";
import { FilePreview } from "../chat/sidecar";
import { ProjectRuntimeProvider, useProjectState } from "../project/runtime";
import { useBrainAction } from "./actions";
import { StateRows } from "./brain-tab";
import { BrainAttentionCard, ProposalCards } from "./cards";
import { HistorySection } from "./history";
import { BrainLinkField } from "./link-field";
import { useBrainChip } from "./host-key";
import { attentionKind, linkOf } from "./model";
import { BrainPageSections, BrainSection } from "./section";
import { SkillsSection } from "./skills-section";

const PREFERENCES = "_meta/voorkeuren.md";

/** At most this many chats on the page; the full list lives under "Jouw brein" in the sidebar. */
const MAX_CHATS = 5;

/** The app's one page column (as Sessies, Instellingen): the title starts where every other page title starts. */
function Shell(props: { children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto" aria-label={copy.brain.personal.label} data-testid="personal-page">
        <div className={PAGE_COLUMN}>
          <PageHeader title={copy.shell.brain} actions={props.actions} />
          <div className="flex flex-col gap-10 px-4 pb-16 sm:px-8">
            <BrainPageSections.Provider value>{props.children}</BrainPageSections.Provider>
          </div>
        </div>
      </main>
    </div>
  );
}

/** Preferences the AI follows in every project: the file itself. */
function PreferencesSection(props: { brain: Brain }) {
  const backend = useBackend();
  const files = useQuery({ queryKey: keys.files(props.brain.projectId), queryFn: () => backend.config.files(props.brain.projectId), staleTime: 15_000 });
  const [preview, setPreview] = useState<string | null>(null);
  const hasPreferences = (files.data ?? []).some((file) => file.path === PREFERENCES);
  return (
    <BrainSection title={copy.brain.personal.preferences}>
      <Row
        label={hasPreferences ? copy.brain.personal.preferencesRow : <span className="font-normal text-muted-foreground">{copy.brain.personal.preferencesNone}</span>}
        action={
          hasPreferences ? (
            <Button variant="secondary" size="sm" onClick={() => setPreview(PREFERENCES)}>
              {copy.brain.personal.preferencesOpen}
            </Button>
          ) : undefined
        }
      />
      <FilePreview projectId={props.brain.projectId} chatId={null} path={preview} onClose={() => setPreview(null)} />
    </BrainSection>
  );
}

function ExcludedRow(props: { brain: Brain; readOnly: boolean }) {
  const current = props.brain.status.excluded.join(", ");
  const [value, setValue] = useState(current);
  const { busy, run, brains } = useBrainAction(props.brain.projectId);
  const folders = value.split(",").map((folder) => folder.trim()).filter(Boolean);
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border py-2.5">
      <label className="text-sm font-medium text-foreground" htmlFor="brain-excluded">
        {copy.brain.excluded}
      </label>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:max-w-sm">
        <Input id="brain-excluded" value={value} disabled={props.readOnly} onChange={(event) => setValue(event.target.value)} placeholder={copy.brain.excludedPlaceholder} />
        <Button variant="secondary" size="sm" disabled={props.readOnly || busy !== null || value === current} onClick={() => void run("excluded", () => brains.setExcluded(props.brain.projectId, folders), copy.settings.saved)}>
          {copy.brain.personal.excludedSave}
        </Button>
      </div>
    </div>
  );
}

/**
 * Mijn agent's own place online (W25), through the same tested link field (I-8). The panel says in one line
 * what goes there and who sees it (A32, P9); while it is open the row has no button of its own, so "Koppelen"
 * stands once. Linked: the link as pasted, and its actions in the row's menu ("Ontkoppelen", locked with the
 * reason while the server cannot: P4). The stored address only behind Technische details (A21).
 */
function PrivateRepoRow(props: { brain: Brain; readOnly: boolean }) {
  const { busy, run, brains } = useBrainAction(props.brain.projectId);
  const [open, setOpen] = useState(false);
  const [check, setCheck] = useState<RemoteCheck | null>(null);
  const cloud = /\/Library\/(Mobile Documents|CloudStorage)\/|\/(OneDrive|Dropbox|Google Drive)( [^/]*)?\//i.test(props.brain.path);
  if (cloud) return <Row label={copy.brain.privateRepo} value={<Locked>{copy.brain.privateRepoCloud}</Locked>} />;
  const link = linkOf(props.brain.status);
  if (link) {
    return (
      <Row
        label={copy.brain.privateRepo}
        hint={copy.brain.privateRepoState}
        value={<span className="font-mono text-xs" data-testid="private-repo-link">{link}</span>}
        action={
          <Menu
            align="end"
            trigger={
              <Button variant="quiet" size="icon-sm" aria-label={copy.brain.privateRepoActions}>
                <Ellipsis />
              </Button>
            }
          >
            <MenuItem icon={<Lock />} disabled reason={copy.brain.privateRepoUnlinkLocked}>
              {copy.brain.privateRepoUnlink}
            </MenuItem>
          </Menu>
        }
      />
    );
  }
  return (
    <>
      <Row
        label={copy.brain.privateRepo}
        value={open ? undefined : copy.brain.privateRepoNone}
        action={
          open ? undefined : (
            <Button variant="secondary" size="sm" disabled={props.readOnly} aria-expanded={open} onClick={() => setOpen(true)} data-testid="private-repo-open">
              {copy.brain.personal.privateRepoLink}
            </Button>
          )
        }
      />
      {open ? (
        <div className="border-b border-border py-3" data-testid="private-repo-panel">
          <div className="rounded-2xl bg-muted/70 p-4">
            <p className="mb-3 text-sm text-foreground">{copy.brain.privateRepoLinkNote}</p>
            <BrainLinkField check={check} onCheck={setCheck} label={copy.brain.privateRepoLabel} placeholder={copy.brain.privateRepoPlaceholder} disabled={props.readOnly || busy !== null} autoFocus />
            <div className="mt-3 flex items-center gap-2">
              <Button
                variant="primary"
                disabled={props.readOnly || busy !== null || !check?.ok}
                onClick={() => {
                  if (check?.ok) void run("remote", () => brains.attachRemote(props.brain.projectId, check.sshUrl), copy.brain.privateRepoLinked).then(() => setOpen(false));
                }}
              >
                {copy.brain.personal.privateRepoLink}
              </Button>
              <Button variant="quiet" disabled={busy !== null} onClick={() => setOpen(false)}>
                {copy.common.cancel}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** The brain's own chat home (#/p/:id): the composer with the vault as its folder. */
function startChat(projectId: string) {
  navigate({ name: "project", projectId, chatId: null });
  focusComposer();
}

/** While a card waits for the user (the brain's own decision, a proposal), its main button wins: this one is outlined (P7). */
function NewChatButton(props: { projectId: string }) {
  const brain = useBrain(props.projectId);
  const proposals = useProposals();
  const waiting = (brain !== null && attentionKind(brain.status) !== null) || (proposals.data ?? []).length > 0;
  return (
    <Button variant={waiting ? "secondary" : "primary"} size="lg" data-testid="brain-new-chat" onClick={() => startChat(props.projectId)}>
      <Plus />
      {copy.ui2.shell.newSession}
    </Button>
  );
}

/** The other page of Mijn agent, with the same name (besluit C5): its gesprekken and bestanden. */
function ToProjectPage(props: { projectId: string }) {
  return (
    <Button variant="secondary" size="lg" data-testid="personal-to-project-page" onClick={() => navigate({ name: "project", projectId: props.projectId, chatId: null })}>
      <FolderOpen />
      {copy.ui2.project.personal.toProjectPage}
    </Button>
  );
}

/** The chats with the personal brain itself, newest first (decision B1 keeps them out of the project list). */
function ChatsSection(props: { project: Project }) {
  const chats = useProjectState((state) => state.chats);
  const chatsState = useProjectState((state) => state.chatsState);
  const recent = useMemo(
    () =>
      Object.values(chats)
        .filter((chat) => !chat.parentId && !chat.archived)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, MAX_CHATS),
    [chats],
  );
  return (
    <BrainSection title={copy.brain.personal.chats}>
      {chatsState === "loading" && !recent.length ? (
        <div className="flex flex-col gap-3 py-3" aria-busy="true">
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-4 w-56" />
        </div>
      ) : recent.length ? (
        <ul className="flex flex-col" data-testid="brain-chats">
          {recent.map((chat) => (
            <ChatRow key={chat.id} project={props.project} chat={chat} />
          ))}
        </ul>
      ) : (
        <Row label={<span className="font-normal text-muted-foreground">{copy.brain.personal.chatsNone}</span>} />
      )}
    </BrainSection>
  );
}

function PersonalBrain(props: { brain: Brain; project: Project | null; readOnly: boolean }) {
  const { brain } = props;
  const backend = useBackend();
  const chip = useBrainChip(brain.status);
  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm" data-testid="brain-state" data-state={brain.status.state}>
          <BookOpen className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
          {chip ? <StatusChip status={chip.status} label={chip.label} className="text-sm" /> : null}
        </div>
        <BrainAttentionCard projectId={brain.projectId} link={false} />
        {/* What does not go along to the other devices, with the reason (A30). */}
        {props.project ? <StateRows brain={brain} project={props.project} /> : null}
        <ProposalCards all />
      </div>
      {props.project ? (
        <ProjectRuntimeProvider projectId={props.project.id}>
          <ChatsSection project={props.project} />
        </ProjectRuntimeProvider>
      ) : null}
      <PreferencesSection brain={brain} />
      {/* One agent: what it does on Voor jou and Taken is set in the app settings, reached from here. */}
      <BrainSection title={copy.today.settings.group}>
        <Row
          label={copy.today.settings.onPage}
          action={
            <Button variant="secondary" size="sm" data-testid="agent-today-settings" onClick={() => navigate({ name: "settings", group: "agent" })}>
              {copy.brain.personalOpen}
            </Button>
          }
        />
      </BrainSection>
      {backend.capabilities.harness ? <SkillsSection personalId={brain.projectId} readOnly={props.readOnly} /> : null}
      <HistorySection projectId={brain.projectId} readOnly={props.readOnly} restorable />
      <BrainSection title={copy.brain.personal.privacy}>
        <ExcludedRow key={brain.status.excluded.join(",")} brain={brain} readOnly={props.readOnly} />
        <PrivateRepoRow brain={brain} readOnly={props.readOnly} />
      </BrainSection>
      <Disclosure label={copy.brain.technical.title} panelClassName="ps-0" testId="brain-technical">
        <div className="border-t border-border">
          <Row label={copy.brain.technical.folder} value={<code className="font-mono text-xs">{brain.path}</code>} action={<OpenFolderButton path={brain.path} />} />
          {brain.status.remote ? <Row label={copy.brain.technical.address} value={<code className="font-mono text-xs">{brain.status.remote}</code>} /> : null}
        </div>
      </Disclosure>
    </>
  );
}

/**
 * Jouw brein (`#/brein`, brief §8, decision B1): the personal brain as something that follows the
 * person, not a project row. Its proposals, preferences and history; a lock with the reason when
 * brains are off (P4). The agent is made on the first start, so there is no set-up card: until it is
 * listed the page shows its loading state.
 */
export function PersonalPage() {
  const backend = useBackend();
  const status = useStatus();
  const brains = useBrains();
  const projects = useProjects();
  const readOnly = status.data?.readOnly ?? false;
  const personal = (brains.data ?? []).find((brain) => brain.status.kind === "personal") ?? null;
  const project = personal ? ((projects.data ?? []).find((candidate) => candidate.id === personal.projectId) ?? null) : null;
  if (!backend.capabilities.brains) {
    return (
      <Shell>
        <BrainSection title={copy.brain.personalTitle}>
          <Row label={copy.brain.personalTitle} value={<Locked>{copy.brain.locked}</Locked>} />
        </BrainSection>
      </Shell>
    );
  }
  if (!personal) {
    return (
      <Shell>
        <div className="flex flex-col gap-3" aria-hidden="true">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Shell>
    );
  }
  return (
    <Shell
      actions={
        project ? (
          <>
            <ToProjectPage projectId={project.id} />
            <NewChatButton projectId={project.id} />
          </>
        ) : undefined
      }
    >
      <PersonalBrain brain={personal} project={project} readOnly={readOnly} />
    </Shell>
  );
}
