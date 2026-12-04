import { useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";

import type { Model } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Menu, MenuItem, MenuLabel } from "~/components/ui/menu";
import { Tooltip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { copy } from "~/copy";


/**
 * The turn's hover actions (brief §7): Kopieer, and "Nogmaals met ander model" (a copy of the
 * session up to this turn, sent again). What a turn delivered shows as document cards
 * (`DocumentCard` in document-panel.tsx).
 */

export function CopyButton(props: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  const label = props.label ?? copy.chat.turn.copy;
  return (
    <Tooltip label={done ? copy.chat.turn.copied : label}>
      <Button
        variant="quiet"
        size="icon-sm"
        className={props.className}
        aria-label={label}
        onClick={() => {
          void navigator.clipboard?.writeText(props.text).then(() => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1_500);
          });
        }}
      >
        {done ? <Check /> : <Copy />}
      </Button>
    </Tooltip>
  );
}

/**
 * The turn's quiet actions, shown on hover, focus and touch: copy the answer, run the same
 * question again with another model. The list names models the way the key does (C3).
 */
export function TurnActionsRow(props: { answer: string; models: readonly Model[]; currentModel: string | null; onRerun: (model: string) => void; className?: string }) {
  const others = props.models.filter((model) => model.id !== props.currentModel);
  return (
    <div className={cn("flex h-8 items-center gap-0.5 opacity-0 transition-opacity duration-100 group-hover/turn:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100", props.className)}>
      {props.answer ? <CopyButton text={props.answer} /> : null}
      {props.models.length ? (
        <Menu
          align="start"
          trigger={
            <Button variant="quiet" size="sm" className="gap-1.5 text-xs">
              <RefreshCw className="size-3.5!" />
              {copy.chat.turn.rerun}
            </Button>
          }
        >
          <MenuLabel>{copy.chat.turn.rerun}</MenuLabel>
          {(others.length ? others : props.models).map((model) => (
            <MenuItem key={model.id} onClick={() => props.onRerun(model.id)}>
              {model.name}
            </MenuItem>
          ))}
        </Menu>
      ) : null}
    </div>
  );
}
