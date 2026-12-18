import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, Folder, MessageSquarePlus, Mic, RotateCcw, RotateCw } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, projectHasKey, startModel, usePersonalBrain, useProjects, useRecording, useStatus } from "~/backend/queries";
import { BackendError, type Recording, type RecordingDetail } from "~/backend/types";
import { ProseHtml } from "~/components/prose-html";
import { PAGE_TITLE_FOCUS, PageHeader, useDocumentTitle } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { EmptyState, MetaLine, Skeleton, Spinner } from "~/components/ui/misc";
import { Select } from "~/components/ui/select";
import { TabPanel, Tabs } from "~/components/ui/tabs";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { formatDateTime } from "~/lib/format";
import { renderMarkdown } from "~/lib/markdown";
import { href, navigate } from "~/lib/router";

import { sendFirstMessage } from "../chat/first-message";
import { useUi } from "../shell/ui-store";
import { formatClock, recordingState } from "./model";
import { RecordingStatusChip, RecordingsLocked, recordingMeta } from "./recording-list";

const t = copy.ui2.global.recording;
const NO_PROJECT = "__none";
/** While a report is being made the detail asks again on the list's rhythm, so "verschijnt vanzelf" holds. */
const PROCESSING_POLL_MS = 15_000;

type DetailTab = "report" | "transcript";

/** "Opnames / title": the breadcrumb above the title, the first part a link back. */
function Breadcrumb(props: { title?: string }) {
  return (
    <nav aria-label={t.breadcrumb} className="flex min-w-0 items-center gap-1.5">
      <a href={href({ name: "recordings" })} className="shrink-0 rounded-[5px] font-medium text-ink-muted transition-colors duration-100 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring">
        {t.breadcrumb}
      </a>
      {props.title ? (
        <>
          <span aria-hidden="true" className="text-subtle-foreground">
            /
          </span>
          <span className="min-w-0 truncate font-normal text-muted-foreground" aria-current="page">
            {props.title}
          </span>
        </>
      ) : null}
    </nav>
  );
}

/** The page title, wrapping instead of truncating: a meeting title is often long and is the whole point of the page. */
function RecordingTitle(props: { children: string }) {
  useDocumentTitle(props.children);
  return (
    <h1 tabIndex={-1} data-page-title="" className={cn("min-w-0 text-3xl font-semibold text-balance break-words text-foreground sm:text-4xl", PAGE_TITLE_FOCUS)}>
      {props.children}
    </h1>
  );
}

function Frame(props: { children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto" data-testid="recording-detail">
        <div className="mx-auto w-full max-w-[52rem] pb-16">{props.children}</div>
      </main>
    </div>
  );
}

function LoadingDetail() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-8 sm:px-8" aria-busy="true" aria-label={copy.common.loading}>
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <Skeleton className="mt-6 h-9 w-56 rounded-full" />
      <Skeleton className="mt-4 h-5 w-full" />
      <Skeleton className="h-5 w-11/12" />
      <Skeleton className="h-5 w-4/5" />
    </div>
  );
}

/** A box for a report that is not there (yet): still processing, or failed. */
function ReportNotice(props: { tone: "processing" | "failed"; title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 rounded-shell bg-surface-soft px-6 py-5" role="status">
      {props.tone === "processing" ? <Spinner className="mt-1 shrink-0" /> : <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-11" />}
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-lg font-semibold text-foreground">{props.title}</p>
        <p className="text-base text-muted-foreground">{props.body}</p>
      </div>
    </div>
  );
}

function Transcript(props: { recording: RecordingDetail }) {
  if (props.recording.transcript.length === 0) return <p className="py-6 text-base text-muted-foreground">{t.noTranscript}</p>;
  return (
    <ol className="flex flex-col" aria-label={t.transcriptLabel}>
      {props.recording.transcript.map((line, index) => (
        <li key={`${line.at}-${index}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 border-b border-border py-3 last:border-b-0 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
          <span className="pt-0.5 font-mono text-sm tabular-nums text-subtle-foreground">{formatClock(line.at)}</span>
          <p className="min-w-0 text-base text-foreground">
            <span className="font-semibold">{line.speaker}</span>
            <span className="sr-only">: </span>
            <span className="block text-foreground">{line.text}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}

/**
 * One recorded meeting `#/opnames/:id` (spec §10.4): breadcrumb, the title, its facts, and the
 * tabs Verslag | Transcript. Actions: "Markeer als gecontroleerd" (undo in the toast, P8), "Koppel
 * aan project", and "Start een sessie hierover" (a new session in the linked project with the report
 * as its first message; it opens right away).
 */
export function RecordingDetailPage(props: { recordingId: string }) {
  // A fresh page per recording: going from one to another (history, palette) starts on Verslag again.
  return <RecordingDetail key={props.recordingId} recordingId={props.recordingId} />;
}

function RecordingDetail(props: { recordingId: string }) {
  const backend = useBackend();
  const client = useQueryClient();
  const status = useStatus();
  const projects = useProjects();
  const personalId = usePersonalBrain()?.projectId ?? null;
  const rememberProject = useUi((state) => state.rememberProject);
  const recording = useRecording(props.recordingId);
  const [tab, setTab] = useState<DetailTab>("report");
  const [busy, setBusy] = useState<"review" | "assign" | "start" | null>(null);

  const choices = useMemo(() => (projects.data ?? []).filter((project) => !project.archivedAt && project.id !== personalId), [projects.data, personalId]);
  const processing = recording.data ? recordingState(recording.data) === "processing" : false;
  const { refetch } = recording;

  useEffect(() => {
    if (!processing) return;
    const timer = window.setInterval(() => void refetch(), PROCESSING_POLL_MS);
    return () => window.clearInterval(timer);
  }, [processing, refetch]);

  if (!backend.capabilities.recordings) {
    return (
      <Frame>
        <PageHeader title={copy.ui2.global.recordings.title} />
        <div className="px-4 sm:px-8">
          <RecordingsLocked />
        </div>
      </Frame>
    );
  }

  if (recording.isLoading) {
    return (
      <Frame>
        <LoadingDetail />
      </Frame>
    );
  }

  if (recording.isError || !recording.data) {
    const gone = recording.error instanceof BackendError && recording.error.code === "not_found";
    return (
      <Frame>
        <PageHeader eyebrow={<Breadcrumb />} title={gone ? t.notFound : t.loadFailed} />
        <div className="px-4 sm:px-8">
          <EmptyState
            icon={<Mic />}
            title={gone ? t.notFoundBody : errorText(recording.error)}
            action={
              gone ? (
                <Button variant="secondary" onClick={() => navigate({ name: "recordings" })}>
                  {t.back}
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => void recording.refetch()}>
                  <RotateCw />
                  {copy.ui2.global.recordings.retry}
                </Button>
              )
            }
          />
        </div>
      </Frame>
    );
  }

  const data = recording.data;
  const state = recordingState(data);
  const project = choices.find((entry) => entry.id === data.projectId) ?? null;
  // Linked to a project that was archived since: named as such, not shown as "Geen project".
  const archived = project ? null : ((projects.data ?? []).find((entry) => entry.id === data.projectId && entry.archivedAt) ?? null);
  const model = project ? startModel(status.data, project) : null;
  const startReason = !data.summary
    ? t.startSessionNeedsReport
    : archived
      ? t.startSessionArchived
      : !project
        ? t.startSessionNeedsProject
        : !projectHasKey(status.data, project)
          ? t.startSessionBlocked
          : !model
            ? t.startSessionNeedsModel
            : null;

  /** Puts the changed recording into the detail and refreshes every list (and the sidebar badge). */
  const applied = async (next: Recording) => {
    client.setQueryData<RecordingDetail>(keys.recording(data.id), (old) => (old ? { ...old, ...next } : old));
    await client.invalidateQueries({ queryKey: keys.allRecordings });
  };

  const setReviewed = async (reviewed: boolean, withUndo: boolean) => {
    setBusy("review");
    try {
      await applied(await backend.recordings.setReviewed(data.id, reviewed));
      toast(reviewed ? t.markedReviewed : t.markedUnreviewed, withUndo ? { action: { label: copy.common.undo, onClick: () => void setReviewed(!reviewed, false) } } : {});
    } catch (failure) {
      reportFailure(errorText(failure));
    } finally {
      setBusy(null);
    }
  };

  const assign = async (value: string) => {
    const projectId = value === NO_PROJECT ? null : value;
    if (projectId === data.projectId) return;
    setBusy("assign");
    try {
      await applied(await backend.recordings.assign(data.id, projectId));
      const name = choices.find((entry) => entry.id === projectId)?.name;
      toast(name ? t.assigned(name) : t.unassigned);
    } catch (failure) {
      reportFailure(errorText(failure));
    } finally {
      setBusy(null);
    }
  };

  const startSession = async () => {
    if (!project || !model || !data.summary) return;
    setBusy("start");
    try {
      const chat = await backend.chats.create(project.id, { model, title: t.sessionTitle(data.title) });
      // The report travels as a file, so the session opens with a short question and the report beside it (P11).
      const name = t.reportFile(data.title);
      const file = new File([`# ${data.title}\n\n${data.summary}\n`], name, { type: "text/markdown" });
      sendFirstMessage(backend, chat, {
        text: t.sessionPrompt(data.title, formatDateTime(data.recordedAt)),
        model,
        agent: null,
        attachments: [{ name, mime: "text/markdown", size: file.size, file }],
        command: null,
        skills: [],
      });
      rememberProject(project.id);
      navigate({ name: "project", projectId: project.id, chatId: chat.id });
    } catch (failure) {
      reportFailure(t.startFailed(errorText(failure)));
    } finally {
      setBusy(null);
    }
  };

  const projectItems = [
    { value: NO_PROJECT, label: t.assignNone },
    ...(archived ? [{ value: archived.id, label: t.archived(archived.name), disabled: true }] : []),
    ...choices.map((entry) => ({ value: entry.id, label: entry.name })),
  ];
  const linkedValue = data.projectId && (project || archived) ? data.projectId : NO_PROJECT;

  return (
    <Frame>
      <PageHeader
        eyebrow={<Breadcrumb title={data.title} />}
        title={<RecordingTitle>{data.title}</RecordingTitle>}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <MetaLine parts={recordingMeta(data, undefined)} size="sm" className="text-base" />
          <RecordingStatusChip recording={data} />
        </div>
        {/* One row of actions under the facts (wraps on phones instead of squeezing the title). */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {/* The review slot stays in place after the click (no reflow): it becomes the way back. */}
          {state === "review" ? (
            <Button variant="primary" size="lg" onClick={() => void setReviewed(true, true)} disabled={busy !== null} data-testid="recording-review">
              <CircleCheck />
              {t.markReviewed}
            </Button>
          ) : state === "reviewed" ? (
            <Button variant="outline" size="lg" onClick={() => void setReviewed(false, true)} disabled={busy !== null} data-testid="recording-unreview">
              <RotateCcw />
              {t.markUnreviewed}
            </Button>
          ) : null}
          <Select
            label={t.assignLabel}
            value={linkedValue}
            onValueChange={(value) => void assign(value)}
            items={projectItems}
            disabled={busy !== null}
            icon={
              <>
                <Folder aria-hidden="true" className="text-muted-foreground" />
                <span className="shrink-0 text-muted-foreground">{t.assignPrefix}</span>
              </>
            }
            className="h-10 w-auto max-w-80 min-w-48 gap-2 px-4 text-base ring-border"
          />
          <Button variant="outline" size="lg" onClick={() => void startSession()} disabled={busy !== null || startReason !== null} aria-describedby={startReason ? "recording-start-reason" : undefined} data-testid="recording-start-session">
            <MessageSquarePlus />
            {t.startSession}
          </Button>
        </div>
        {startReason ? (
          <p id="recording-start-reason" className="text-sm text-muted-foreground">
            {startReason}
          </p>
        ) : null}
      </PageHeader>

      <div className="px-4 sm:px-8">
        <Tabs<DetailTab>
          variant="stone"
          value={tab}
          onValueChange={setTab}
          label={t.tabsLabel}
          items={[
            { value: "report", label: t.tabs.report },
            { value: "transcript", label: t.tabs.transcript },
          ]}
          listClassName="mx-0 px-0 pb-3 shadow-[inset_0_-1px_0_var(--color-border)]"
        >
          <TabPanel<DetailTab> value="report" className="pt-6">
            {state === "processing" ? (
              <ReportNotice tone="processing" title={t.processing} body={t.processingBody} />
            ) : state === "failed" || !data.summary ? (
              <ReportNotice tone="failed" title={t.failedTitle} body={t.failedBody} />
            ) : (
              // Sanitized in renderMarkdown (DOMPurify): the report comes from the server.
              <ProseHtml className="bw-prose-lg text-foreground" html={renderMarkdown(data.summary)} />
            )}
          </TabPanel>
          <TabPanel<DetailTab> value="transcript" className="pt-3">
            {state === "processing" && data.transcript.length === 0 ? <ReportNotice tone="processing" title={t.processing} body={t.processingBody} /> : <Transcript recording={data} />}
          </TabPanel>
        </Tabs>
      </div>
    </Frame>
  );
}
