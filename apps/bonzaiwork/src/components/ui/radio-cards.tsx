import type { ReactNode } from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { cn } from "~/lib/cn";

export type RadioCardItem<V extends string> = {
  value: V;
  label: ReactNode;
  /** One line of consequence under the label ("De agent vraagt eerst"); label or hint, never a paragraph (P2). */
  hint?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

/**
 * Options as the design system's ClarifyCard rows (design-system/components/ClarifyCard): bordered 9px rows
 * on the canvas with a 16px radio; the chosen row is calm (a blue hairline and a 3% tint) so the card's one
 * primary button stays the loudest thing. Base UI RadioGroup gives one tab stop, the arrow keys and
 * `aria-checked`. Also for settings choices.
 */
export function RadioCards<V extends string>(props: {
  value: V | null;
  onValueChange: (value: V) => void;
  items: readonly RadioCardItem<V>[];
  /** Names the group for assistive tech; the question itself when inside a Callout. */
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  const isItem = (value: unknown): value is V => props.items.some((item) => item.value === value);
  return (
    <RadioGroup
      value={props.value}
      onValueChange={(value) => {
        if (isItem(value)) props.onValueChange(value);
      }}
      aria-label={props.label}
      disabled={props.disabled}
      className={cn("flex flex-col gap-[7px]", props.className)}
    >
      {props.items.map((item) => (
        <Radio.Root
          key={item.value}
          value={item.value}
          disabled={item.disabled}
          className="group flex min-h-11 select-none items-start gap-2.5 rounded-row border border-control-line bg-canvas px-[13px] py-2.5 text-start outline-none transition-[border-color,background-color] duration-[140ms] hover:border-hover-line hover:bg-source-hover focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring data-[checked]:border-accent/45 data-[checked]:bg-accent/3 data-[disabled]:pointer-events-none data-[disabled]:opacity-45 pointer-coarse:min-h-12 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-4 shrink-0 rounded-full border-[1.5px] border-ink/28 bg-canvas transition-[background-color,border-color,box-shadow] duration-100 group-data-[checked]:border-accent group-data-[checked]:bg-accent group-data-[checked]:shadow-[inset_0_0_0_3px_var(--ds-bg-canvas)]"
          />
          {item.icon ? <span className="mt-0.5 text-ink-muted">{item.icon}</span> : null}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-[7px] text-[13.5px] font-semibold text-ink">{item.label}</span>
            {item.hint ? <span className="text-[12.5px] leading-[1.45] text-ink-muted">{item.hint}</span> : null}
          </span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
