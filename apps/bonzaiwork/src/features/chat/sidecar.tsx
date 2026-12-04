import { useQuery } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import type { Project } from "~/backend/types";
import { ProseHtml } from "~/components/prose-html";
import { Skeleton } from "~/components/ui/misc";
import { Dialog } from "~/components/ui/overlay";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";
import { formatBytes } from "~/lib/format";
import { renderMarkdown } from "~/lib/markdown";

import { ConceptFacts } from "../brain/concept-facts";
import type { OpenLink } from "./file-link";

/**
 * Project file contents (brief §6): the shared query the document panel (`document-panel.tsx`)
 * and the sources read, and a file in a dialog where a page has no panel (workflow outputs,
 * settings).
 */

const MARKDOWN = /\.(md|markdown|mdx)$/i;

/** The query key of a project file's contents; the reader, the document panel and the sources share it. */
export function fileQueryKey(projectId: string, chatId: string | null, path: string) {
  return ["file", projectId, chatId, path];
}

/** A project file's contents (cached per project, session and path). */
export function useFileContent(projectId: string, chatId: string | null, path: string | null) {
  const backend = useBackend();
  return useQuery({
    queryKey: fileQueryKey(projectId, chatId, path ?? ""),
    queryFn: () => backend.config.readFile(projectId, path ?? "", chatId),
    enabled: Boolean(path),
    staleTime: 10_000,
  });
}

/** The absolute path of a project file, with the project's own separators, for "Tonen in map". */
export function absoluteFilePath(project: Project, path: string): string {
  const separator = project.path.includes("\\") ? "\\" : "/";
  return `${project.path.replace(/[\\/]+$/, "")}${separator}${path.split("/").join(separator)}`;
}

/** A project file's contents: Markdown rendered, other text as is. */
function FileBody(props: { projectId: string; chatId: string | null; path: string; onLink?: OpenLink }) {
  const file = useFileContent(props.projectId, props.chatId, props.path);
  if (file.isLoading) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-10/12" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }
  if (file.isError) return <p className="text-sm text-muted-foreground">{errorText(file.error)}</p>;
  const content = file.data?.content;
  if (content === null || content === undefined) return <p className="text-sm text-muted-foreground">{copy.project.reader.noPreview(file.data ? formatBytes(file.data.bytes) : null)}</p>;
  if (MARKDOWN.test(props.path)) {
    // Sanitized in renderMarkdown (DOMPurify): file contents are untrusted.
    return (
      <>
        <ConceptFacts projectId={props.projectId} path={props.path} />
        <ProseHtml html={renderMarkdown(content)} onLink={props.onLink} />
      </>
    );
  }
  return <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed">{content}</pre>;
}

/** A file in a dialog, for pages without a document panel (workflow outputs, settings). */
export function FilePreview(props: { projectId: string; chatId: string | null; path: string | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(props.path)} onOpenChange={(open) => !open && props.onClose()} title={<span className="font-mono text-sm">{props.path}</span>} size="lg">
      {props.path ? <FileBody projectId={props.projectId} chatId={props.chatId} path={props.path} /> : null}
    </Dialog>
  );
}
