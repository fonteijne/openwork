import { useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";

import { choosableModels, starredFirst } from "~/backend/models";
import type { Model } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Menu, MenuItem, MenuLabel } from "~/components/ui/menu";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { formatTime } from "~/lib/format";

import { useStarredModels } from "./starred-models";

const t = copy.chat.turn;

/** Writes `text` to the clipboard; `done` is true for 1.5s after, for the "Copied" state. */
function useCopy(text: string): [boolean, () => void] {
  const [done, setDone] = useState(false);
  const run = () => {
    void navigator.clipboard?.writeText(text).then(() => {
      setDone(true);
      window.setTimeout(() => setDone(false), 1_500);
    });
  };
  return [done, run];
}

/** An icon-only copy button, for the toolbar on your own message. */
export function CopyButton(props: { text: string; label?: string; className?: string }) {
  const [done, run] = useCopy(props.text);
  const label = props.label ?? t.copy;
  return (
    <Tooltip label={done ? t.copied : label}>
      <Button variant="quiet" size="icon-sm" className={props.className} aria-label={label} onClick={run}>
        {done ? <Check /> : <Copy />}
      </Button>
    </Tooltip>
  );
}

/** The footer's quiet pills: 28px, 12px 600, muted until hovered (design-system/components/AssistantMessage). */
const PILL =
  "inline-flex h-7 items-center gap-[5px] rounded-full px-2.5 text-label text-ink-muted transition-colors duration-150 hover:bg-field hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[popup-open]:bg-field data-[popup-open]:text-ink [&_svg]:size-3.5 [&_svg]:shrink-0";

/**
 * The one footer of a reply (design-system/components/AssistantMessage): "Copy · 14:04", flush with the
 * reading column, plus "Try another model", which runs the same question again in a copy of the session.
 * The list names models the way the key does (C3), starred ones first.
 */
export function TurnFooter(props: { answer: string; at: number | null; models: readonly Model[]; currentModel: string | null; onRerun: (model: string) => void }) {
  const [done, run] = useCopy(props.answer);
  const { starred } = useStarredModels();
  const models = choosableModels(props.models);
  const others = starredFirst(models.filter((model) => model.id !== props.currentModel), starred);
  return (
    <div className="-mt-2 flex flex-wrap items-center gap-1.5 [&>:first-child]:-ms-2.5" data-testid="turn-footer">
      {props.answer ? (
        <button type="button" className={PILL} onClick={run}>
          {done ? <Check /> : <Copy />}
          {done ? t.copied : t.copy}
        </button>
      ) : null}
      {models.length ? (
        <Menu
          align="start"
          trigger={
            <button type="button" className={PILL}>
              <RefreshCw />
              {t.rerunShort}
            </button>
          }
        >
          <MenuLabel>{t.rerun}</MenuLabel>
          {(others.length ? others : starredFirst(models, starred)).map((model) => (
            <MenuItem key={model.id} onClick={() => props.onRerun(model.id)}>
              {model.name}
            </MenuItem>
          ))}
        </Menu>
      ) : null}
      {props.at ? (
        <span className="text-micro text-ink-muted tabular-nums select-none before:me-1.5 before:text-ink-kicker before:content-['·']">{formatTime(props.at)}</span>
      ) : null}
    </div>
  );
}
