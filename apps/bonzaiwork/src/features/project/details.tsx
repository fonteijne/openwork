import type { ReactNode } from "react";
import { ArrowUpRight, FileText, FolderOpen } from "lucide-react";

import { useBackend } from "~/backend/context";
import { Button } from "~/components/ui/button";
import { MetaLine, type MetaPart } from "~/components/ui/misc";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

/**
 * Pieces of the project page that used to live in the Details column (spec §10.2: the column is gone):
 * the section heading and the document row of Bestanden.
 */

/** A section of a project tab: a 20px heading, optional action on the right, content below. */
export function ProjectSection(props: { title: ReactNode; action?: ReactNode; children: ReactNode; testId?: string; className?: string }) {
  return (
    <section className={cn("mt-10 first:mt-0", props.className)} data-testid={props.testId}>
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-foreground">{props.title}</h2>
        {props.action}
      </div>
      {props.children}
    </section>
  );
}

/**
 * A document as a row (Bestanden): icon, name, one meta line; the row opens the document panel, the
 * one trailing action shows the file in its folder (S2). Names are plain text, not mono: a document is
 * the person's object, its path is a technical detail (C3).
 */
export function DocumentRow(props: {
  name: string;
  meta: readonly MetaPart[];
  onOpen: () => void;
  /** The absolute path for "Tonen in map"; null hides the action. */
  revealPath: string | null;
  opened?: boolean;
  testId?: string;
  /** A tooltip for the row, such as the file's path when the name is its title. */
  title?: string;
}) {
  const backend = useBackend();
  return (
    <li className="group/row flex min-w-0 items-center gap-1 border-b border-border" data-testid={props.testId}>
      <button
        type="button"
        onClick={props.onOpen}
        aria-current={props.opened ? "true" : undefined}
        title={props.title}
        className={cn(
          "flex min-h-14 min-w-0 flex-1 items-center gap-4 rounded-lg py-2 ps-1 pe-2 text-start outline-none transition-colors duration-100 hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring",
          props.opened && "bg-sand-3 hover:bg-sand-3",
        )}
      >
        <FileText className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-lg font-medium text-foreground">{props.name}</span>
          <MetaLine parts={props.meta} />
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100" aria-hidden="true" />
      </button>
      {props.revealPath && backend.capabilities.revealPath ? (
        <Tooltip label={copy.project.details.reveal}>
          <Button variant="quiet" size="icon-sm" aria-label={copy.project.details.reveal} onClick={() => void backend.desktop.revealPath(props.revealPath ?? "")}>
            <FolderOpen />
          </Button>
        </Tooltip>
      ) : null}
    </li>
  );
}
