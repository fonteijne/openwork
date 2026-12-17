import { useEffect, useRef } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { SHARED_FOLDER } from "@bonzaiwork/policy";
import { FolderOpen, RotateCw, X } from "lucide-react";

import { useBackend } from "~/backend/context";
import type { Project } from "~/backend/types";
import { ProseHtml } from "~/components/prose-html";
import { Button } from "~/components/ui/button";
import { MetaLine, Skeleton } from "~/components/ui/misc";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { folderOf } from "~/lib/file-links";
import { formatBytes } from "~/lib/format";
import { renderMarkdown } from "~/lib/markdown";

import { useMarkdownLinkOpener } from "./file-link";
import { documentTitle, documentTypeKey, extensionOf, isMarkdownPath, withoutLeadingHeading } from "./session-model";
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

/**
 * The document next to the answer (sketch 02, spec §10.1): "Document" pill and "Sluit ×", the meta line,
 * a 40px title, the Markdown (a blockquote renders as the sand "Bewuste keuzes" callout), and the
 * footer "Bron: path" with show-in-folder and reload. Opened through `?bestand=` (survives a reload);
 * reused by the project page for its recent documents and files.
 */
export function DocumentPanel(props: {
  project: Project;
  chatId: string | null;
  path: string;
  onClose: () => void;
  /** Written by this session: the meta line says "Concept" instead of the folder. */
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
  const title = documentTitle(path, content);
  const markdown = isMarkdownPath(path);
  const teamFile = isTeamFile(path);

  // Another document starts at the top.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [path]);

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
        <p className="text-base text-muted-foreground">{errorText(file.error)}</p>
        <Button variant="secondary" size="sm" onClick={() => void file.refetch()}>
          {copy.chat.retry}
        </Button>
      </div>
    );
  } else if (content === null) {
    body = <p className="text-base text-muted-foreground">{copy.project.reader.noPreview(file.data ? formatBytes(file.data.bytes) : null)}</p>;
  } else if (markdown) {
    // Sanitized in renderMarkdown (DOMPurify): file contents are untrusted.
    body = <ProseHtml className="bw-prose-lg text-foreground" html={renderMarkdown(withoutLeadingHeading(content))} onLink={openLink} />;
  } else {
    body = <pre className="overflow-x-auto rounded-lg bg-background p-4 font-mono text-sm leading-relaxed">{content}</pre>;
  }

  return (
    <section className={cn("flex h-full min-h-0 flex-col", props.className)} aria-label={text.label} data-testid="document-panel">
      <div className="mx-6 flex shrink-0 items-center justify-between gap-3 border-b border-border pt-6 pb-4 sm:mx-8">
        <span className="inline-flex h-9 items-center rounded-full bg-stone-3 px-4 text-base font-semibold text-foreground">{text.pill}</span>
        <Button variant="link" size="md" className="text-base" onClick={props.onClose} data-testid="document-close">
          {text.close}
          <X />
        </Button>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-8 sm:px-8" data-testid="sidecar-file">
        <MetaLine parts={documentMetaParts(path, Boolean(props.draft))} />
        <h2 className="mt-2 text-4xl font-semibold break-words text-foreground">{title}</h2>
        <div className="mt-6">{body}</div>
        <div className="mt-8 flex items-center gap-2 border-t border-border pt-4">
          {/* A file of the team says so, and that it is read only; never its folder in the project (A15). */}
          <p className="min-w-0 flex-1 truncate text-sm text-subtle-foreground" title={teamFile ? copy.ui2.project.files.fromTeamReadOnly : path} data-testid="document-source">
            {teamFile ? copy.ui2.project.files.fromTeamReadOnly : text.source(path)}
          </p>
          {backend.capabilities.revealPath && !teamFile ? (
            <Tooltip label={text.reveal}>
              <Button variant="quiet" size="icon-sm" aria-label={text.reveal} onClick={() => void backend.desktop.revealPath(absoluteFilePath(project, path))}>
                <FolderOpen />
              </Button>
            </Tooltip>
          ) : null}
          <Tooltip label={text.reload}>
            <Button
              variant="quiet"
              size="icon-sm"
              aria-label={text.reload}
              aria-busy={reloading}
              onClick={() => {
                if (!reloading) void queryClient.refetchQueries({ queryKey, exact: true });
              }}
            >
              <RotateCw className={cn(reloading && "animate-spin")} />
            </Button>
          </Tooltip>
        </div>
      </div>
    </section>
  );
}
