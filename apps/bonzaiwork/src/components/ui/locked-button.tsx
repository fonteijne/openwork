import { useId, type ReactNode } from "react";
import { Lock } from "lucide-react";

import { Button, type ButtonSize, type ButtonVariant } from "~/components/ui/button";
import { Tooltip } from "~/components/ui/tooltip";

/**
 * A button that stays in its place but is locked, with the reason (DESIGN.md P4): a lock instead of its icon, the reason
 * in a tooltip and, for a screen reader, as its description. A disabled button takes no pointer events, so the wrapper
 * carries the tooltip.
 */
export function LockedButton(props: { label: ReactNode; reason: string; testId: string; variant?: ButtonVariant; size?: ButtonSize }) {
  const reasonId = useId();
  return (
    <Tooltip label={props.reason}>
      <span className="inline-flex">
        <Button variant={props.variant ?? "quiet"} size={props.size} disabled aria-describedby={reasonId} data-testid={props.testId}>
          <Lock />
          {props.label}
        </Button>
        <span id={reasonId} className="sr-only">
          {props.reason}
        </span>
      </span>
    </Tooltip>
  );
}
