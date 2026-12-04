import { forwardRef, useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";

import { useBackend } from "~/backend/context";
import { Button } from "~/components/ui/button";
import { MetaLine, Skeleton } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";

import { baseName, documentSummary, documentTitle, type SessionSource } from "./session-model";
import { useFileContent } from "./sidecar";

const text = copy.ui2.session.sources;

const dayMonth = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long" });
const dayMonthYear = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric" });

/** "30 november" (with the year when it is not this year). */
export function sourceDate(timestamp: number, now = Date.now()): string {
  return new Date(timestamp).getFullYear() === new Date(now).getFullYear() ? dayMonth.format(timestamp) : dayMonthYear.format(timestamp);
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Only the first rows of a long list read their file for a description line; the rest say how the file was used. */
const READ_LIMIT = 12;

/** True once the element has come near the view; it stays true. */
function useNearView(enabled: boolean) {
  const ref = useRef<HTMLLIElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!enabled || near || !element) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setNear(true);
    }, { rootMargin: "200px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, near]);
  return { ref, near };
}

type SourceRowProps = { meta: readonly string[]; title: string; description: string | null; action?: { label: string; onClick: () => void }; loading?: boolean };

const SourceRow = forwardRef<HTMLLIElement, SourceRowProps>(function SourceRow(props, ref) {
  return (
    <li ref={ref} className="border-b border-border py-7" data-testid="source-row">
      <MetaLine parts={props.meta} />
      <h3 className="mt-1.5 text-2xl font-semibold break-words text-foreground">{props.title}</h3>
      {/* One line about the source (sketch 03); the whole line is in its title attribute. */}
      {props.loading ? <Skeleton className="mt-2 h-5 w-3/4" /> : props.description ? <p className="mt-1.5 line-clamp-1 text-lg text-muted-foreground" title={props.description}>{props.description}</p> : null}
      {props.action ? (
        <Button variant="link" size="md" className="mt-2 text-base" onClick={props.action.onClick}>
          {props.action.label}
          <ArrowUpRight />
        </Button>
      ) : null}
    </li>
  );
});

function FileSource(props: { projectId: string; chatId: string; source: Extract<SessionSource, { kind: "file" }>; read: boolean; onOpen: (path: string) => void }) {
  // The file is read for its title and first line only when its row comes near the view.
  const view = useNearView(props.read);
  const file = useFileContent(props.projectId, props.chatId, props.read && view.near ? props.source.path : null);
  const content = file.data?.content;
  return (
    <SourceRow
      ref={view.ref}
      meta={[sourceDate(props.source.at), text.kinds.file]}
      title={documentTitle(props.source.path, content)}
      description={documentSummary(content) ?? (props.source.changed ? text.wroteFile : text.readFile)}
      loading={file.isLoading}
      action={{ label: text.openDocument, onClick: () => props.onOpen(props.source.path) }}
    />
  );
}

/**
 * "Bronnen" (sketch 03, spec §10.1): what the session's answers were based on, one row per source with
 * its date and kind, a title, one line about it, and a way to open it. Derived from the steps
 * (see `sessionSources`); recordings ("Gesprek") need a server route and do not show yet.
 */
export function SourcesView(props: { projectId: string; chatId: string; sources: readonly SessionSource[]; onOpenFile: (path: string) => void }) {
  const backend = useBackend();
  const openUrl = (url: string) => backend.desktop.openUrl(url).catch((failure: unknown) => toast(errorText(failure), { tone: "error" }));
  return (
    <section aria-labelledby="sources-title" data-testid="session-sources">
      <div className="border-b border-border pb-8">
        <h2 id="sources-title" className="text-4xl font-semibold text-foreground">
          {text.title}
        </h2>
        <p className="mt-3 text-lg text-muted-foreground">{props.sources.length ? text.subtitle : text.empty}</p>
      </div>
      {props.sources.length ? (
        <ul>
          {props.sources.map((source, index) => {
            switch (source.kind) {
              case "file":
                return <FileSource key={source.key} projectId={props.projectId} chatId={props.chatId} source={source} read={index < READ_LIMIT} onOpen={props.onOpenFile} />;
              case "web":
                return (
                  <SourceRow
                    key={source.key}
                    meta={[sourceDate(source.at), text.kinds.web]}
                    title={source.title ?? hostOf(source.url)}
                    description={source.summary ?? source.url}
                    action={{ label: text.openPage, onClick: () => void openUrl(source.url) }}
                  />
                );
              case "websearch":
                return <SourceRow key={source.key} meta={[sourceDate(source.at), text.webSearch]} title={`“${source.query}”`} description={text.searched(`“${source.query}”`)} />;
              case "brain":
                return <SourceRow key={source.key} meta={[sourceDate(source.at), text.kinds.brain]} title={baseName(source.note)} description={text.fromBrain(source.brain)} />;
            }
          })}
        </ul>
      ) : null}
    </section>
  );
}
