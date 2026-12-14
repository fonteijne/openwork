import { lazy, Suspense, useEffect, useRef } from "react";

import { useBackend } from "~/backend/context";
import { useBrains, useProjects, useStatus } from "~/backend/queries";
import { BrandMark } from "~/components/brand";
import { PAGE_COLUMN, PageHeader } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { EmptyState, Skeleton } from "~/components/ui/misc";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { navigate, parse, routeProjectId, routeTab, settingsGroupOf, useRoute, type Route } from "~/lib/router";

import { HomePage } from "./features/home/home-page";
import { needsFirstStart } from "./features/onboarding/gate";
import { AppShell } from "./features/shell/app-shell";

// Voor jou ships with the first load; every other page is its own chunk, fetched on first visit
// (the project page a little earlier, below).
const loadProjectPage = () => import("./features/project/project-page");
// Opened straight on a project: fetch its page alongside the backend, not after the first render.
if (window.location.hash.startsWith("#/p/")) void loadProjectPage();
const ProjectPage = lazy(() => loadProjectPage().then((module) => ({ default: module.ProjectPage })));
const ProjectsPage = lazy(() => import("./features/projects/projects-page").then((module) => ({ default: module.ProjectsPage })));
const RoutinesPage = lazy(() => import("./features/routines/routines-page").then((module) => ({ default: module.RoutinesPage })));
const AppSettingsPage = lazy(() => import("./features/settings/app-settings").then((module) => ({ default: module.AppSettingsPage })));
const PersonalPage = lazy(() => import("./features/brain/personal-page").then((module) => ({ default: module.PersonalPage })));
const Onboarding = lazy(() => import("./features/onboarding/onboarding").then((module) => ({ default: module.Onboarding })));
const TasksPage = lazy(() => import("./features/tasks/tasks-page").then((module) => ({ default: module.TasksPage })));
const RecordingsPage = lazy(() => import("./features/recordings/recordings-page").then((module) => ({ default: module.RecordingsPage })));
const RecordingDetailPage = lazy(() => import("./features/recordings/recording-detail-page").then((module) => ({ default: module.RecordingDetailPage })));
const SessionsPage = lazy(() => import("./features/sessions/sessions-page").then((module) => ({ default: module.SessionsPage })));
const NewSessionPage = lazy(() => import("./features/sessions/new-session-page").then((module) => ({ default: module.NewSessionPage })));

const INTENT_EVENTS = ["pointerover", "touchstart", "focusin"] as const;

/**
 * Fetch the project page's code the moment a pointer, finger or focus lands on
 * a project link, and otherwise once the first screen has long settled, so it
 * never competes with the first paint.
 */
function prefetchProjectPage(): () => void {
  let done = false;
  const load = () => {
    if (done) return;
    done = true;
    stop();
    void loadProjectPage();
  };
  const onIntent = (event: Event) => {
    if (event.target instanceof Element && event.target.closest('a[href^="#/p/"]')) load();
  };
  const timer = window.setTimeout(() => (typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(load) : load()), 10_000);
  function stop() {
    window.clearTimeout(timer);
    for (const type of INTENT_EVENTS) document.removeEventListener(type, onIntent, true);
  }
  for (const type of INTENT_EVENTS) document.addEventListener(type, onIntent, { capture: true, passive: true });
  return stop;
}

/**
 * A page chunk is still on its way: keep the card, show the page's shape (a big title, rows) in the
 * shared page column, so the title does not jump when the page lands.
 */
function PageSkeleton() {
  return (
    <div className="flex h-full flex-col" aria-busy="true" aria-label={copy.boot.connecting}>
      <div className={cn(PAGE_COLUMN, "flex flex-col gap-4 px-4 pt-6 sm:px-8 sm:pt-8")}>
        <Skeleton className="h-10 w-2/5 rounded-lg" />
        <Skeleton className="mt-4 h-32 w-full rounded-window" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

/**
 * Loading keeps the destination layout (DESIGN.md States): the tab bar, the stone sidebar and the
 * white content card. index.html carries the same markup, so the window paints before any script
 * runs and React takes over without a visible change.
 */
function ShellSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-shell" aria-busy="true" aria-label={copy.boot.connecting}>
      <div className="h-14 shrink-0" data-titlebar="tabs" />
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-64 shrink-0 flex-col gap-2 px-4 pt-3 lg:flex">
          <div className="flex h-10 items-center gap-2.5">
            <BrandMark className="size-7" />
            <span className="text-lg font-semibold tracking-tight text-foreground">{copy.appName}</span>
          </div>
          <Skeleton className="mt-2 h-10 w-full rounded-full bg-background" />
          <Skeleton className="mt-4 h-6 w-4/5" />
          <Skeleton className="h-6 w-3/5" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-6 w-3/5" />
          <Skeleton className="mt-6 h-6 w-4/5" />
          <Skeleton className="h-6 w-2/3" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col bg-background sm:mb-2 sm:me-2 sm:ms-2 sm:rounded-window sm:shadow-card lg:ms-0">
          {/* The Voor jou shape: the big title, the composer, two cards. */}
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pt-6 sm:px-8 sm:pt-8">
            <Skeleton className="h-10 w-2/5 rounded-lg" />
            <Skeleton className="mt-4 h-32 w-full rounded-window" />
            <Skeleton className="mt-4 h-5 w-32" />
            <Skeleton className="h-24 w-full rounded-shell" />
            <Skeleton className="h-24 w-full rounded-shell" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Unavailable(props: { message: string; onRetry: () => void }) {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <BrandMark className="mb-2 size-10" />
      <h1 className="text-base font-semibold">{copy.boot.unavailable}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{props.message}</p>
      <Button variant="secondary" onClick={props.onRetry}>
        {copy.boot.retry}
      </Button>
    </main>
  );
}

/** An unknown hash: the sidebar stays filled, the page says so and offers the way back (C6). */
function NotFound() {
  return (
    <div className={cn(PAGE_COLUMN, "flex h-full flex-col")}>
      <PageHeader title={copy.shell.notFoundTitle} />
      <EmptyState
        title={copy.shell.notFoundBody}
        action={
          <Button variant="secondary" onClick={() => navigate({ name: "home" })}>
            {copy.shell.notFoundAction}
          </Button>
        }
      />
    </div>
  );
}

function Page(props: { route: Route }) {
  const { route } = props;
  const tab = routeTab(route);
  const projectId = routeProjectId(route);
  if (tab && projectId) {
    return (
      <ProjectPage
        projectId={projectId}
        tab={tab}
        chatId={route.name === "project" ? route.chatId : null}
        routineId={route.name === "project-routines" ? route.routineId : null}
        group={route.name === "project-settings" ? (route.group ?? settingsGroupOf(route.section)) : route.name === "project-brain" ? "brein" : "project"}
        section={route.name === "project-settings" ? (route.section ?? null) : null}
      />
    );
  }
  switch (route.name) {
    case "home":
    case "onboarding":
      return <HomePage />;
    case "tasks":
      return <TasksPage />;
    case "recordings":
      return <RecordingsPage />;
    case "recording":
      return <RecordingDetailPage recordingId={route.recordingId} />;
    case "sessions":
      return <SessionsPage />;
    case "new-session":
      return <NewSessionPage projectId={route.projectId} />;
    case "projects":
      return <ProjectsPage />;
    case "routines":
      return <RoutinesPage projectId={null} routineId={route.routineId} />;
    case "brain":
      return <PersonalPage />;
    case "settings":
      return <AppSettingsPage group={route.group ?? null} />;
    case "not-found":
      return <NotFound />;
    default:
      return <NotFound />;
  }
}

/** Without a project, the app-level pages go to #/welkom (brief §3). */
function needsOnboarding(route: Route): boolean {
  switch (route.name) {
    case "home":
    case "tasks":
    case "recordings":
    case "recording":
    case "sessions":
    case "new-session":
    case "projects":
    case "routines":
    case "settings":
    case "brain":
    case "onboarding":
      return true;
    default:
      return false;
  }
}

export function App() {
  const route = useRoute();
  const status = useStatus();
  const projects = useProjects();
  const brainsOn = useBackend().capabilities.brains;
  const brains = useBrains();
  const needsUserKey = status.data?.keyMode === "user" && !status.data.user.hasKey;
  // Without the personal brain and a first project the app-level pages go to #/welkom in every key
  // mode (brief §3; delen-op-verzoek §3a); the welcome screen links a personal key first when that
  // mode needs one. Where the server has no brains the rule is the old one: no project.
  const firstRun = needsFirstStart({ brains: brains.data, projects: projects.data, brainsOn });
  const gated = Boolean(status.data) && (needsUserKey || (firstRun && needsOnboarding(route)));

  // A project route the gate sent to #/welkom: where the person goes once the gate lifts.
  const bounced = useRef<Route | null>(null);
  useEffect(() => {
    if (!status.data) return;
    if (gated && route.name !== "onboarding") {
      bounced.current = routeProjectId(route) ? route : null;
      navigate({ name: "onboarding" }, { replace: true });
      return;
    }
    // Read the hash as it is now: "Begin" may already have opened the new project between this
    // render and the effect, and that destination must not be replaced by Vandaag.
    if (!gated && route.name === "onboarding" && parse(window.location.hash).name === "onboarding") {
      navigate(bounced.current ?? { name: "home" }, { replace: true });
    }
    if (!gated) bounced.current = null;
  }, [gated, route, status.data]);

  // Opening a project is the next step from almost every first screen.
  useEffect(prefetchProjectPage, []);

  if (status.isLoading || (projects.isLoading && !projects.data) || (brainsOn && brains.isLoading && !brains.data)) return <ShellSkeleton />;
  if (status.isError) return <Unavailable message={errorText(status.error)} onRetry={() => void status.refetch()} />;
  if (gated)
    return (
      <Suspense fallback={<ShellSkeleton />}>
        <Onboarding />
      </Suspense>
    );

  return (
    <AppShell route={route} projectId={routeProjectId(route)}>
      <Suspense fallback={<PageSkeleton />}>
        <Page route={route} />
      </Suspense>
    </AppShell>
  );
}
