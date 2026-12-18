import { useEffect, useRef } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { SHARED_FOLDER } from "@bonzaiwork/policy";
import { FolderOpen, Globe, RotateCw, X } from "lucide-react";

import { useBackend } from "~/backend/context";
import type { Project } from "~/backend/types";
import { ProseHtml } from "~/components/prose-html";
import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { MetaLine, Skeleton } from "~/components/ui/misc";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { folderOf } from "~/lib/file-links";
import { formatBytes } from "~/lib/format";
import { renderMarkdown } from "~/lib/markdown";

import { openProjectFile, useMarkdownLinkOpener } from "./file-link";
import { documentTitle, documentTypeKey, extensionOf, isHtmlPath, isMarkdownPath, withoutFrontmatter } from "./session-model";
import { PanelTab, usePanelTabs } from "./side-panel";
import { absoluteFilePath, fileQueryKey, useFileContent } from "./sidecar";

const text = copy.ui2.session.document;

/** "Markdown", "Word", or the extension in capitals for anything else. */
export function documentTypeLabel(path: string): string {
  const key = documentTypeKey(path);
  if (key) return text.types[key];
  const extension = extensionOf(path);
  return extension ? extension.toUpperCase() : "";
}

/**
 * The quiet line above a document's title: "Concept" for a document this session wrote (a draft by the
 * agent), "Van je team · alleen lezen" for a file of the team, otherwise its folder; then its type, except
 * for a note ("Markdown" is a word of the trade: B2). Never a folder of the team's copy (A15).
 */
/** A file of the team: in the project it sits under the shared folder. */
const isTeamFile = (path: string) => path.startsWith(`${SHARED_FOLDER}/`);

export function documentMetaParts(path: string, draft: boolean): string[] {
  const where = draft ? text.draft : isTeamFile(path) ? copy.ui2.project.files.fromTeamReadOnly : folderOf(path);
  return [where, isMarkdownPath(path) ? "" : documentTypeLabel(path)].filter((part) => part.length > 0);
}

/** The document's title ("Scherm-PRD nieuwe werkplek"), from its first `# h1` once the file is read. */
export function useDocumentHeading(projectId: string, chatId: string | null, path: string): string {
  const file = useFileContent(projectId, chatId, path);
  return documentTitle(path, file.data?.content);
}

/** Deliverables that are not text: their card carries the extension as a badge (design-system/components/FileOutputCard). */
const BADGED = new Set(["docx", "xlsx", "pptx", "pdf"]);

/**
 * A document the turn delivered (design-system/components/ArtifactCard): a flat card with the title, the
 * meta line and one button that opens it beside the reply; once open, the button turns blue-tinted and
 * says so. Office files and PDFs show their extension as a badge. Nothing opens by itself (S5).
 */
export function DocumentCard(props: { projectId: string; chatId: string | null; path: string; opened: boolean; onOpen: () => void }) {
  const title = useDocumentHeading(props.projectId, props.chatId, props.path);
  const extension = extensionOf(props.path);
  return (
    <div className="flex items-center gap-3 rounded-[12px] border border-line bg-canvas px-3.5 py-3 transition-colors duration-150 hover:border-control-line-hover" data-testid="document-card" title={props.path}>
      {BADGED.has(extension) ? (
        <span aria-hidden="true" className="flex h-7 min-w-9 shrink-0 items-center justify-center rounded-[6px] bg-accent-soft px-1.5 text-[10px] font-extrabold tracking-[0.02em] text-accent uppercase">
          {extension}
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-ink">{title}</p>
        <MetaLine parts={documentMetaParts(props.path, true)} className="block text-caption text-ink-muted" />
      </div>
      <button
        type="button"
        onClick={props.onOpen}
        aria-label={props.opened ? undefined : text.openLabel(title)}
        aria-pressed={props.opened}
        className={cn(
          "inline-flex h-7 shrink-0 items-center rounded-full border px-3 text-label transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          props.opened ? "border-transparent bg-accent-soft text-accent" : "border-control-line bg-control text-ink shadow-control hover:border-control-line-hover",
        )}
      >
        {props.opened ? text.opened : text.openBeside}
      </button>
    </div>
  );
}

/** A tab of the panel, named by its document's title. */
function DocumentTab(props: { project: Project; chatId: string | null; path: string; selected: boolean; onClose: () => void }) {
  const title = useDocumentHeading(props.project.id, props.chatId, props.path);
  return (
    <PanelTab
      title={title}
      browser={isHtmlPath(props.path)}
      selected={props.selected}
      onSelect={() => openProjectFile({ projectId: props.project.id, chatId: props.chatId, path: props.path })}
      onClose={props.onClose}
    />
  );
}

/**
 * The panel's Browser tab, the browser in the app (design-system PanelTab, prototype `.sp-pane-browser`; ui-v3 V3-9):
 * a web page from the project, under a bar with where it is. The page is the agent's work and not trusted: it runs in
 * a sandbox with its own origin, so its scripts work but reach nothing of the app (no cookies, storage or window).
 */
function BrowserPane(props: { path: string; html: string; title: string }) {
  return (
    <div role="tabpanel" className="flex min-h-0 flex-1 flex-col" data-testid="browser-pane">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-hairline bg-panel px-3 py-2">
        <p className="flex h-[30px] min-w-0 flex-1 items-center gap-1.5 rounded-full border border-control-line bg-canvas px-2.5 text-[12px] font-medium text-ink" title={props.path}>
          <Globe aria-hidden="true" className="size-3 shrink-0 text-ink-muted" />
          <span className="sr-only">{text.address}: </span>
          <span className="min-w-0 truncate">{props.path}</span>
        </p>
      </div>
      <iframe title={text.page(props.title)} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={props.html} className="min-h-0 w-full flex-1 border-0 bg-white" />
    </div>
  );
}

/**
 * The document next to the answer (design-system/components/PanelTab, PanelMarkdown): a 52px tab bar with every
 * document opened in this session, Show in folder, Reload and Close; under it the open document with its path as a
 * kicker, in the panel's Markdown, at most 680px wide. Opened through `?bestand=` (survives a reload); also on the
 * project page, for its recent documents and files. Closing the last tab closes the panel.
 */
export function DocumentPanel(props: {
  project: Project;
  chatId: string | null;
  path: string;
  onClose: () => void;
  /** Written by this session: the kicker says "Draft" instead of the folder. */
  draft?: boolean;
  className?: string;
}) {
  const backend = useBackend();
  const { project, path } = props;
  const file = useFileContent(project.id, props.chatId, path);
  const openLink = useMarkdownLinkOpener(project, props.chatId, folderOf(path));
  const scroller = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const queryKey = fileQueryKey(project.id, props.chatId, path);
  const reloading = useIsFetching({ queryKey, exact: true }) > 0;
  const content = file.data?.content ?? null;
  const markdown = isMarkdownPath(path);
  const page = isHtmlPath(path) && content !== null;
  const title = documentTitle(path, content ?? undefined);
  const teamFile = isTeamFile(path);
  const { tabs, close } = usePanelTabs(props.chatId ?? `project:${project.id}`, path);

  // Another document starts at the top.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [path]);

  const closeTab = (tab: string) => {
    const next = close(tab);
    if (next === null) props.onClose();
    else if (next !== path) openProjectFile({ projectId: project.id, chatId: props.chatId, path: next });
  };

  let body;
  if (file.isLoading) {
    body = (
      <div className="flex flex-col gap-3" aria-busy="true">
        <Skeleton className="h-7 w-1/2" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-10/12" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  } else if (file.isError) {
    body = (
      <div className="flex flex-col items-start gap-3">
        <p className="text-[14px] text-ink-muted">{errorText(file.error)}</p>
        <Button variant="secondary" size="sm" onClick={() => void file.refetch()}>
          {copy.chat.retry}
        </Button>
      </div>
    );
  } else if (content === null) {
    body = <p className="text-[14px] text-ink-muted">{copy.project.reader.noPreview(file.data ? formatBytes(file.data.bytes) : null)}</p>;
  } else if (markdown) {
    // Sanitized in renderMarkdown (DOMPurify): file contents are untrusted.
    body = <ProseHtml className="bw-prose-panel" html={renderMarkdown(withoutFrontmatter(content))} onLink={openLink} />;
  } else {
    body = <pre className="overflow-x-auto rounded-card bg-code p-4 font-mono text-[12.5px] leading-relaxed text-ink">{content}</pre>;
  }

  return (
    <section className={cn("relative flex h-full min-h-0 flex-col", props.className)} aria-label={text.label} data-testid="document-panel">
      <div className="flex h-[52px] shrink-0 items-center gap-1 border-b border-hairline ps-4 pe-3">
        <div role="tablist" aria-label={text.label} className="-my-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1 [scrollbar-width:none]">
          {tabs.map((tab) => (
            <DocumentTab key={tab} project={project} chatId={props.chatId} path={tab} selected={tab === path} onClose={() => closeTab(tab)} />
          ))}
        </div>
        {backend.capabilities.revealPath && !teamFile ? (
          <Tooltip label={text.reveal}>
            <IconButton variant="chrome" label={text.reveal} onClick={() => void backend.desktop.revealPath(absoluteFilePath(project, path))}>
              <FolderOpen />
            </IconButton>
          </Tooltip>
        ) : null}
        <Tooltip label={text.reload}>
          <IconButton
            variant="chrome"
            label={text.reload}
            aria-busy={reloading}
            onClick={() => {
              if (!reloading) void queryClient.refetchQueries({ queryKey, exact: true });
            }}
          >
            <RotateCw className={cn(reloading && "animate-spin")} />
          </IconButton>
        </Tooltip>
        <IconButton label={text.close} onClick={props.onClose} className="ms-1" data-testid="document-close">
          <X />
        </IconButton>
      </div>
      {page ? (
        <BrowserPane path={path} html={content} title={title} />
      ) : (
        <>
          <div ref={scroller} role="tabpanel" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[34px] pt-7 pb-14 max-sm:px-5" data-testid="sidecar-file">
            <div className="mx-auto max-w-[680px]">
              {/* A file of the team says so, and that it is read only; never its folder in the project (A15). */}
              <p className="mb-3 truncate text-[11.5px] font-semibold tracking-[0.015em] text-ink-kicker" title={teamFile ? copy.ui2.project.files.fromTeamReadOnly : path} data-testid="document-source">
                {teamFile ? copy.ui2.project.files.fromTeamReadOnly : [path, ...documentMetaParts(path, Boolean(props.draft)).slice(1)].join(" · ")}
              </p>
              {body}
            </div>
          </div>
          {/* The page fades out at the bottom of the panel, as in the prototype. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-7 rounded-b-card bg-linear-to-b from-transparent to-[var(--bw-stone-100)]" />
        </>
      )}
    </section>
  );
}
