import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SHARED_FOLDER } from "@bonzaiwork/policy";
import { FileText, FolderOpen, Upload } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, usePersonalBrain, useProjectFiles, useStatus } from "~/backend/queries";
import type { Project, ProjectFile } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { EmptyState, Section, Skeleton } from "~/components/ui/misc";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { projectRelativePath } from "~/lib/file-links";
import { relativeTime } from "~/lib/format";
import { fileName, isSystemFile, touchedFiles } from "~/lib/tools";

import { useOpenedFile, useOpenProjectFile } from "../chat/file-link";
import { documentTitle, isMarkdownPath } from "../chat/session-model";
import { absoluteFilePath, useFileContent } from "../chat/sidecar";
import { DocumentRow } from "./details";
import { PROJECT_COLUMN } from "./frame";
import { ownFiles } from "./project-model";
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
 * One file of Bestanden: its title, when it changed and the session that changed it; no folder and no type
 * (A15). A file of the team is read like any other; it has no "Tonen in map" (the copy is BonzaiWork's), and
 * says it is the team's and read only instead of its place in the project. `twin`: a file with the same name
 * stands in the other group, so the row says where it comes from.
 */
function FileRow(props: { project: Project; file: ProjectFile; chat: string | null; opened: boolean; twin: boolean; onOpen: () => void }) {
  const { file } = props;
  const title = useFileTitle(props.project.id, file.path);
  const shared = file.layer === "shared";
  return (
    <DocumentRow
      name={title}
      title={shared ? text.fromTeamReadOnly : file.path}
      meta={[props.twin ? (shared ? text.teamOrigin : text.ownOrigin) : null, copy.project.changed(relativeTime(file.updatedAt)).toLowerCase(), props.chat ? text.changedIn(props.chat) : null]}
      opened={props.opened}
      onOpen={props.onOpen}
      revealPath={shared ? null : absoluteFilePath(props.project, file.path)}
    />
  );
}

/** "kortingsbeleid" for "30 Resources/Kortingsbeleid.md": what makes two files look the same in the list. */
const nameKey = (path: string) => fileName(path).replace(/\.md$/i, "").toLowerCase();

/** One list of Bestanden, newest first, in pages: each shown Markdown row reads its file for its title. */
function FileList(props: { project: Project; files: ProjectFile[]; changedIn: Map<string, string> | null; twins: Set<string>; testId: string }) {
  const openFile = useOpenProjectFile(props.project, null);
  const opened = useOpenedFile(props.project.id);
  const [shown, setShown] = useState(PAGE);
  return (
    <ul className="flex flex-col" data-testid={props.testId}>
      {props.files.slice(0, shown).map((file) => (
        <FileRow key={file.path} project={props.project} file={file} chat={props.changedIn?.get(file.path) ?? null} opened={opened === file.path} twin={props.twins.has(nameKey(file.path))} onOpen={() => openFile(file.path)} />
      ))}
      {props.files.length > shown ? (
        <li className="pt-3">
          <Button variant="secondary" size="sm" onClick={() => setShown((count) => count + PAGE)}>
            {text.more(props.files.length - shown)}
          </Button>
        </li>
      ) : null}
    </ul>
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
  const changedIn = useChangedIn(props.project.path);
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const readOnly = status.data?.readOnly ?? false;
  // The files BonzaiWork and the AI keep for themselves are no files of the user (A15, A10).
  // Mijn agent shows its own files, not those of the projects in it (A19).
  const personal = usePersonalBrain()?.projectId === props.project.id;
  const shown = useMemo(
    () => ownFiles(files.data ?? [], personal).filter((file) => !isSystemFile(file.layer === "shared" ? file.path.slice(SHARED_FOLDER.length + 1) : file.path)),
    [files.data, personal],
  );
  const sorted = useMemo(() => shown.filter((file) => file.layer === "own").sort((a, b) => b.updatedAt - a.updatedAt), [shown]);
  const fromTeam = useMemo(() => shown.filter((file) => file.layer === "shared").sort((a, b) => b.updatedAt - a.updatedAt), [shown]);
  // A name in both groups: each row then says where it comes from (A15).
  const twins = useMemo(() => {
    const own = new Set(sorted.map((file) => nameKey(file.path)));
    return new Set(fromTeam.map((file) => nameKey(file.path)).filter((key) => own.has(key)));
  }, [sorted, fromTeam]);

  const upload = async (list: FileList) => {
    const items = Array.from(list);
    if (!items.length) return;
    setUploading(true);
    try {
      for (const file of items) await backend.composer.upload(props.project.id, file);
      await client.invalidateQueries({ queryKey: keys.files(props.project.id) });
      toast(copy.project.files.uploaded(items.length));
    } catch (failure) {
      reportFailure(errorText(failure));
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="min-h-0 flex-1 overflow-y-auto" aria-label={copy.project.files.label}>
      <div className={cn(PROJECT_COLUMN, "pt-5 pb-16")}>
        <div className="flex flex-wrap items-center gap-3 pb-2">
          <p className="min-w-0 flex-1 text-base text-muted-foreground">{files.data ? text.count(shown.length) : null}</p>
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
              <div data-testid="files-own-section">
                <Section title={text.own}>
                  <FileList project={props.project} files={sorted} changedIn={changedIn} twins={twins} testId="files-list" />
                </Section>
              </div>
            ) : null}
            {fromTeam.length ? (
              <div data-testid="files-shared-section" className={cn(sorted.length > 0 && "pt-8")}>
                <Section title={text.fromTeam}>
                  <FileList project={props.project} files={fromTeam} changedIn={null} twins={twins} testId="files-shared" />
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
