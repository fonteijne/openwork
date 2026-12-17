import { Disclosure } from "~/components/ui/disclosure";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

/**
 * A failure in the app's own sentence (C6), red because it is one (C5), with what the server said behind
 * "Technische details" only (B1.3, P3).
 */
export function ProblemLine(props: { sentence: string; detail: string | null; testId?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1", props.className)}>
      <p className="text-sm text-destructive-foreground" role="alert" data-testid={props.testId}>
        {props.sentence}
      </p>
      <ServerSaid sentence={props.sentence} detail={props.detail} />
    </div>
  );
}

/** What the server said, behind one labelled row only (B1.3, P3); nothing when it says the same as the app. */
export function ServerSaid(props: { sentence: string; detail: string | null }) {
  return props.detail && props.detail !== props.sentence ? (
    <Disclosure label={copy.brain.technical.title} size="sm" panelClassName="ps-1">
      <p className="text-xs text-muted-foreground">{props.detail}</p>
    </Disclosure>
  ) : null;
}
