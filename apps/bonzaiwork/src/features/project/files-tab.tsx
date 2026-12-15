import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SHARED_FOLDER } from "@bonzaiwork/policy";
import { FileText, FolderOpen, Upload } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useProjectFiles, useStatus } from "~/backend/queries";
import type { Project, ProjectFile } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { EmptyState, Section, Skeleton } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { folderOf, projectRelativePath } from "~/lib/file-links";
import { relativeTime } from "~/lib/format";
import { touchedFiles } from "~/lib/tools";

import { documentTypeLabel } from "../chat/document-panel";
import { useOpenedFile, useOpenProjectFile } from "../chat/file-link";
import { documentTitle, isMarkdownPath } from "../chat/session-model";
import { absoluteFilePath, useFileContent } from "../chat/sidecar";
import { DocumentRow } from "./details";
import { PROJECT_COLUMN } from "./frame";
import { useProjectState } from "./runtime";

const text = copy.ui2.project.files;
const PAGE = 40;

/**
 * A document's name, the same everywhere on the project page (recent documents, Bestanden, Updates,
 * the panel): the first `# h1` of a Markdown file, else the file name. Only Markdown is read for it.
 */
export function useFileTitle(projectId: string, path: string): string {
  const content = useFileContent(projectId, null, isMarkdownPath(path) ? path : null);
  return documentTitle(path, content.data?.content);
}

/**
 * One file of Bestanden: its title, folder · type · when · the session that changed it. A file of
 * the team's shared layer is read like any other; it has no "Tonen in map" (the copy is BonzaiWork's).
 */
function FileRow(props: { project: Project; file: ProjectFile; chat: string | null; opened: boolean; onOpen: () => void }) {
  const { file } = props;
  const title = useFileTitle(props.project.id, file.path);
  return (
    <DocumentRow
      name={title}
      title={file.path}
      meta={[folderOf(file.layer === "shared" ? file.path.slice(SHARED_FOLDER.length + 1) : file.path) || copy.project.files.folderRoot, documentTypeLabel(file.path), copy.project.changed(relativeTime(file.updatedAt)).toLowerCase(), props.chat ? text.changedIn(props.chat) : null]}
      opened={props.opened}
      onOpen={props.onOpen}
      revealPath={file.layer === "shared" ? null : absoluteFilePath(props.project, file.path)}
    />
  );
}

/** The session that changed each file, as far as the loaded messages say. */
export function useChangedIn(projectPath: string): Map<string, string> {
  const messages = useProjectState((state) => state.messages);
  const chats = useProjectState((state) => state.chats);
  return useMemo(() => {
    const map = new Map<string, string>();
    for (const [chatId, entry] of Object.entries(messages)) {
      const chat = chats[chatId];
      if (!chat) continue;
      for (const file of touchedFiles(entry.list)) {
        if (!file.changed) continue;
        const path = projectRelativePath(file.path, projectPath);
        if (path && !map.has(path)) map.set(path, sessionTitle(chat));
      }
    }
    return map;
  }, [messages, chats, projectPath]);
}

/**
 * Bestanden (spec §10.2): `config.files` newest first as document rows (name, folder · type · when ·
 * the session that changed it as far as known); a row opens the document panel next to the page.
 * "Uploaden" and "Map tonen" stand above the rows.
 */
export function FilesTab(props: { project: Project }) {
  const backend = useBackend();
  const client = useQueryClient();
  const status = useStatus();
  const files = useProjectFiles(props.project.id);
  const openFile = useOpenProjectFile(props.project, null);
  const opened = useOpenedFile(props.project.id);
  const changedIn = useChangedIn(props.project.path);
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  // Long folders show in pages: each shown Markdown row reads its file for its title.
  const [shown, setShown] = useState(PAGE);
  const readOnly = status.data?.readOnly ?? false;
  const sorted = useMemo(() => [...(files.data ?? [])].filter((file) => file.layer === "own").sort((a, b) => b.updatedAt - a.updatedAt), [files.data]);
  const fromTeam = useMemo(() => [...(files.data ?? [])].filter((file) => file.layer === "shared").sort((a, b) => b.updatedAt - a.updatedAt), [files.data]);
  const [teamShown, setTeamShown] = useState(PAGE);

  const upload = async (list: FileList) => {
    const items = Array.from(list);
    if (!items.length) return;
    setUploading(true);
    try {
      for (const file of items) await backend.composer.upload(props.project.id, file);
      await client.invalidateQueries({ queryKey: keys.files(props.project.id) });
      toast(copy.project.files.uploaded(items.length));
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="min-h-0 flex-1 overflow-y-auto" aria-label={copy.project.files.label}>
      <div className={cn(PROJECT_COLUMN, "pt-5 pb-16")}>
        <div className="flex flex-wrap items-center gap-3 pb-2">
          <p className="min-w-0 flex-1 text-base text-muted-foreground">{files.data ? text.count(files.data.length) : null}</p>
          <input ref={input} type="file" multiple hidden onChange={(event) => event.target.files && void upload(event.target.files).finally(() => (event.target.value = ""))} />
          {backend.capabilities.revealPath ? (
            <Button variant="outline" className="rounded-full" onClick={() => void backend.desktop.revealPath(props.project.path)} data-testid="files-reveal">
              <FolderOpen />
              {copy.project.showFolder}
            </Button>
          ) : null}
          <Button variant="secondary" className="rounded-full" disabled={readOnly || uploading} aria-busy={uploading} onClick={() => input.current?.click()} data-testid="files-upload">
            <Upload />
            {uploading ? copy.project.files.uploading : copy.project.upload}
          </Button>
        </div>
        {files.isLoading ? (
          <ul className="flex flex-col" aria-busy="true">
            {["w-1/3", "w-1/2", "w-2/5"].map((width) => (
              <li key={width} className="flex h-14 items-center gap-4 border-b border-border ps-1">
                <Skeleton className="size-5" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className={cn("h-4", width)} />
                  <Skeleton className="h-3 w-40" />
                </div>
              </li>
            ))}
          </ul>
        ) : files.isError ? (
          <p className="pt-4 text-base text-muted-foreground">
            {text.loadFailed}{" "}
            <Button variant="link" size="md" onClick={() => void files.refetch()}>
              {text.retry}
            </Button>
          </p>
        ) : sorted.length || fromTeam.length ? (
          <>
            {sorted.length ? (
              <ul className="flex flex-col" data-testid="files-list">
                {sorted.slice(0, shown).map((file) => (
                  <FileRow key={file.path} project={props.project} file={file} chat={changedIn.get(file.path) ?? null} opened={opened === file.path} onOpen={() => openFile(file.path)} />
                ))}
                {sorted.length > shown ? (
                  <li className="pt-3">
                    <Button variant="secondary" size="sm" onClick={() => setShown((count) => count + PAGE)}>
                      {text.more(sorted.length - shown)}
                    </Button>
                  </li>
                ) : null}
              </ul>
            ) : null}
            {fromTeam.length ? (
              <div data-testid="files-shared-section" className={cn(sorted.length > 0 && "pt-8")}>
                <Section title={text.fromTeam}>
                  <ul className="flex flex-col" data-testid="files-shared">
                    {fromTeam.slice(0, teamShown).map((file) => (
                      <FileRow key={file.path} project={props.project} file={file} chat={null} opened={opened === file.path} onOpen={() => openFile(file.path)} />
                    ))}
                    {fromTeam.length > teamShown ? (
                      <li className="pt-3">
                        <Button variant="secondary" size="sm" onClick={() => setTeamShown((count) => count + PAGE)}>
                          {text.more(fromTeam.length - teamShown)}
                        </Button>
                      </li>
                    ) : null}
                  </ul>
                </Section>
              </div>
            ) : null}
          </>
        ) : (
          <EmptyState
            icon={<FileText />}
            title={copy.project.filesEmpty}
            action={
              <Button variant="secondary" disabled={readOnly || uploading} onClick={() => input.current?.click()}>
                <Upload />
                {copy.project.upload}
              </Button>
            }
          />
        )}
      </div>
    </main>
  );
}
