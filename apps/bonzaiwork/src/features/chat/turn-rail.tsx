import { copy } from "~/copy";
import { cn } from "~/lib/cn";

const t = copy.ui2.session.rail;

/**
 * The turn rail (prototype `.turn-rail`, ui-v3 V3-12): a thin tick per question at the right edge of the chat,
 * the one in view in blue. Hover or focus shows the question in a dark chip; a click brings it to the top. Only
 * with two questions or more, and not in a pane narrower than 520px.
 */
export function TurnRail(props: { questions: readonly { id: string; text: string }[]; current: number; onJump: (index: number) => void }) {
  if (props.questions.length < 2) return null;
  return (
    <nav aria-label={t.label} className="absolute end-3 top-1/2 z-[16] flex -translate-y-1/2 flex-col items-end gap-0.5 px-0.5 py-1 @max-[520px]/wsmain:hidden" data-testid="turn-rail">
      {props.questions.map((question, index) => {
        const current = index === props.current;
        const label = question.text.replace(/\s+/g, " ").trim() || t.untitled(index + 1);
        return (
          <span key={question.id} className="group/tick relative flex items-center justify-end">
            <button
              type="button"
              onClick={() => props.onJump(index)}
              aria-current={current ? "true" : undefined}
              aria-label={t.jump(index + 1, label)}
              className="flex h-6 w-6 items-center justify-end px-[3px] outline-none"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "block rounded-full transition-[width,height,background-color] duration-150 ease-spring",
                  current ? "h-0.5 w-3 bg-accent" : "h-[1.5px] w-1.5 bg-ink/18 group-hover/tick:h-0.5 group-hover/tick:w-3.5 group-hover/tick:bg-ink group-focus-within/tick:h-0.5 group-focus-within/tick:w-3.5 group-focus-within/tick:bg-ink",
                )}
              />
            </button>
            <span
              aria-hidden="true"
              className="pointer-events-none invisible absolute end-[calc(100%+6px)] top-1/2 max-w-60 -translate-y-1/2 translate-x-1 rounded-[8px] bg-[#242424] px-2.5 py-[5px] text-[12px] leading-[1.35] font-medium text-white opacity-0 shadow-float transition-[opacity,transform] duration-150 group-hover/tick:visible group-hover/tick:translate-x-0 group-hover/tick:opacity-100 group-focus-within/tick:visible group-focus-within/tick:translate-x-0 group-focus-within/tick:opacity-100"
            >
              <span className="block truncate">{label}</span>
            </span>
          </span>
        );
      })}
    </nav>
  );
}
