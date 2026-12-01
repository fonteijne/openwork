import { useId, type ReactNode } from "react";
import { ArrowRight, BookOpen, Lock, UserPlus } from "lucide-react";

import { useBackend } from "~/backend/context";
import { useBrain, useBrainAuthor, useMembers } from "~/backend/queries";
import type { Member, Project } from "~/backend/types";
import { Avatar } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Chip } from "~/components/ui/chip";
import { MetaLine, Skeleton } from "~/components/ui/misc";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { href } from "~/lib/router";

import { BrainLine } from "../brain/brain-line";
import { ProjectSection } from "./details";
import { PROJECT_COLUMN } from "./frame";
import { VisibilityPills } from "./settings-rows";

const text = copy.ui2.project.members;
const visibility = copy.ui2.project.visibility;

function MemberRow(props: { member: Member }) {
  const { member } = props;
  // "Jij (jij)" says it twice: the marker only follows a real name.
  const marker = member.you && member.name.trim().toLocaleLowerCase("nl-NL") !== text.you.toLocaleLowerCase("nl-NL");
  return (
    <li className="flex min-h-16 items-center gap-4 border-b border-border py-3" data-testid="member-row">
      <Avatar name={member.name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-lg font-medium text-foreground">
          {member.name}
          {marker ? <span className="ms-2 text-base font-normal text-muted-foreground">({text.youMarker})</span> : null}
        </span>
        {member.email ? <MetaLine parts={[member.email]} /> : null}
      </div>
      <Chip className="bg-stone-3">{text.roles[member.role]}</Chip>
    </li>
  );
}

/**
 * "Teamleden toevoegen", present but locked (P4): the row names the action, the lock and the reason;
 * there is no invite route yet, so there is no button to press.
 */
function AddMembersRow() {
  return (
    <li className="flex min-h-16 items-center gap-4 border-b border-border py-3" data-testid="members-add-locked">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-soft text-muted-foreground" aria-hidden="true">
        <UserPlus className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2 text-lg font-medium text-muted-foreground">
          <span className="min-w-0 break-words">{text.add}</span>
          <Lock className="size-4 shrink-0" strokeWidth={1.5} role="img" aria-label={text.lockedMark} />
        </span>
        <span className="text-sm text-muted-foreground">{text.addLocked}</span>
      </div>
    </li>
  );
}

function LinkRow(props: { title: string; body: string; target: string; icon: ReactNode }) {
  return (
    <li className="border-b border-border">
      <a href={props.target} className="group flex min-h-16 items-center gap-4 rounded-lg py-3 ps-1 pe-2 outline-none transition-colors duration-100 hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-soft text-muted-foreground [&_svg]:size-4" aria-hidden="true">
          {props.icon}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-lg font-medium text-foreground">{props.title}</span>
          <span className="text-sm text-muted-foreground">{props.body}</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </a>
    </li>
  );
}

/**
 * Leden (spec §10.2): who sees the project ("Alleen jij" / "Delen met team", the team choice locked
 * where the backend cannot share), the members with their role, and the brain's share and join flows.
 * Without a members backend the list is "Jij" (the brain author's name) and a locked invite row.
 */
export function MembersTab(props: { project: Project }) {
  const backend = useBackend();
  const members = useMembers(props.project.id);
  const author = useBrainAuthor();
  const brain = useBrain(props.project.id);
  const labelId = useId();
  const brainHref = href({ name: "project-settings", projectId: props.project.id, group: "brein" });
  const youName = author.data?.author?.name ?? author.data?.suggested?.name ?? text.you;

  let list: ReactNode;
  if (!backend.capabilities.members) {
    list = <MemberRow member={{ id: "you", name: youName, email: author.data?.author?.email ?? null, role: "owner", you: true }} />;
  } else if (members.isLoading) {
    list = (
      <li className="flex min-h-16 items-center gap-4 border-b border-border py-3" aria-busy="true">
        <Skeleton className="size-8 rounded-full" />
        <Skeleton className="h-4 w-48" />
      </li>
    );
  } else if (members.isError) {
    list = (
      <li className="border-b border-border py-4 text-base text-muted-foreground">
        {text.loadFailed}{" "}
        <Button variant="link" size="md" onClick={() => void members.refetch()}>
          {text.retry}
        </Button>
      </li>
    );
  } else {
    const rows = members.data ?? [];
    // An empty list from the server still has the person in it (spec §7: the UI derives "Alleen jij").
    list = rows.length ? rows.map((member) => <MemberRow key={member.id} member={member} />) : <MemberRow member={{ id: "you", name: youName, email: null, role: "owner", you: true }} />;
  }

  return (
    <main className="min-h-0 flex-1 overflow-y-auto" aria-label={text.title} data-testid="project-members">
      <div className={cn(PROJECT_COLUMN, "pt-6 pb-16")}>
        <div className="max-w-[48rem]">
          <ProjectSection title={<span id={labelId}>{text.visibilityTitle}</span>}>
            <VisibilityPills project={props.project} labelledBy={labelId} />
            <p className="mt-3 text-base text-muted-foreground">{props.project.visibility === "team" ? visibility.teamBody : visibility.privateBody}</p>
          </ProjectSection>

          <ProjectSection title={text.listTitle}>
            <ul className="flex flex-col border-t border-border">
              {list}
              <AddMembersRow />
            </ul>
          </ProjectSection>

          {backend.capabilities.brains ? (
            <ProjectSection title={text.brainTitle}>
              {brain ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <BrainLine projectId={props.project.id} />
                  <a href={brainHref} className="text-base font-semibold text-electric-11 underline-offset-4 hover:underline">
                    {text.brainOpen}
                  </a>
                </div>
              ) : (
                <ul className="flex flex-col border-t border-border">
                  <LinkRow title={text.brainShare} body={text.brainShareBody} target={brainHref} icon={<BookOpen />} />
                  <LinkRow title={text.brainJoin} body={text.brainJoinBody} target={brainHref} icon={<UserPlus />} />
                </ul>
              )}
            </ProjectSection>
          ) : null}
        </div>
      </div>
    </main>
  );
}
