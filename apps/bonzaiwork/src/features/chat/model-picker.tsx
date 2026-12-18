import { useState, type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import { Slider } from "@base-ui/react/slider";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Search, Star } from "lucide-react";

import { AUTO_START_STEP, autoName, BONZAI_STEPS, bonzaiModels, dialLevels, isAutoModel, missingSteps, startEffort, starredFirst } from "~/backend/models";
import type { Effort, Model, ModelChoice } from "~/backend/types";
import { copy, listNames } from "~/copy";
import { cn } from "~/lib/cn";

import { useStarredModels } from "./starred-models";

const t = copy.ui2.session.model;

const levelLabel = (effort: Effort | undefined) => (effort ? t.efforts[effort].label : "");

/** "Auto · Analyst and Auto · Architect": the steps Auto is missing, by the names the app gives them; null for all four. */
function missingNames(steps: readonly number[]): string | null {
  return steps.length === BONZAI_STEPS.length ? null : listNames(steps.map((step) => autoName(t.steps[step]?.label ?? "")));
}

/**
 * The tactile slider of the picker: a track of dots, the white thumb, the axis under it. Auto's four steps from
 * Faster to Smarter, or a model's levels as the effort dial (design-system/components/ModelPicker).
 */
function StopSlider(props: { stops: readonly string[]; value: number; onValue: (index: number) => void; label: string; axis: readonly [string, string] }) {
  const last = props.stops.length - 1;
  // The thumb glows more and its blue core grows as the stop rises.
  const intensity = last > 0 ? props.value / last : 0;
  return (
    <div className="mt-4 select-none">
      <Slider.Root value={props.value} min={0} max={last} step={1} thumbAlignment="edge" onValueChange={(value) => props.onValue(value)}>
        <Slider.Control className="relative flex h-8 cursor-pointer touch-none items-center">
          <Slider.Track className="relative h-6 w-full overflow-hidden rounded-full border-2 border-periwinkle bg-slider-track">
            <Slider.Indicator className="rounded-full bg-slider-fill transition-[width] duration-[260ms] ease-spring" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-[14px] inset-y-0 flex items-center justify-between">
              {props.stops.map((stop, index) => (
                <span key={stop} className={cn("size-[5px] rounded-full transition-[opacity,transform] duration-200", index === props.value ? "scale-50 opacity-0" : index < props.value ? "bg-white/95" : "bg-accent/28")} />
              ))}
            </span>
          </Slider.Track>
          <Slider.Thumb
            aria-label={props.label}
            getAriaValueText={(_, value) => props.stops[value] ?? ""}
            className="flex size-8 items-center justify-center rounded-full border border-periwinkle bg-slider-thumb outline-none transition-[left,transform,box-shadow,border-color] duration-[260ms] ease-spring hover:scale-105 hover:border-accent/42 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[dragging]:scale-110 data-[dragging]:border-accent"
            style={{ boxShadow: `0 4px 5px rgba(0, 0, 0, 0.16), 0 4px ${10 + intensity * 10}px rgba(0, 0, 210, ${0.18 + intensity * 0.24})` }}
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-accent transition-[opacity,transform] duration-300" style={{ opacity: 0.18 + intensity * 0.72, transform: `scale(${0.68 + intensity * 0.42})` }} />
          </Slider.Thumb>
        </Slider.Control>
      </Slider.Root>
      <div className="mt-2 flex justify-between text-[11px] font-medium text-ink-muted">
        <span className={cn(props.value === 0 && "font-semibold text-ink")}>{props.axis[0]}</span>
        <span className={cn(props.value === last && "font-semibold text-ink")}>{props.axis[1]}</span>
      </div>
    </div>
  );
}

const ROW =
  "flex w-full items-center gap-2.5 rounded-row px-[9px] py-2 text-start transition-[background-color,transform] duration-[140ms] hover:bg-field active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const GROUP_LABEL = "px-[9px] pt-[7px] pb-[3px] text-[10px] font-bold tracking-[0.05em] text-ink-muted uppercase";

function SelectedCheck(props: { on: boolean }) {
  return <Check aria-hidden="true" className={cn("size-3.5 shrink-0 text-accent transition-[opacity,transform] duration-150", props.on ? "scale-100 opacity-100" : "scale-75 opacity-0")} />;
}

/** One model in the list: choosing it, and its star beside it. */
function ModelRow(props: { model: Model; selected: boolean; starred: boolean; onPick: () => void; onStar: () => void }) {
  return (
    <li className="group/row flex items-center gap-0.5">
      <button type="button" onClick={props.onPick} className={cn(ROW, "min-w-0 flex-1", props.selected && "bg-accent/6")} aria-pressed={props.selected}>
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{props.model.name}</span>
        <SelectedCheck on={props.selected} />
      </button>
      <button
        type="button"
        onClick={props.onStar}
        aria-pressed={props.starred}
        aria-label={props.starred ? t.unstar(props.model.name) : t.star(props.model.name)}
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-[opacity,background-color,color] duration-150 hover:bg-field focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:opacity-100",
          props.starred ? "text-accent" : "text-ink-muted opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100",
        )}
      >
        <Star aria-hidden="true" className="size-3.5" fill={props.starred ? "currentColor" : "none"} />
      </button>
    </li>
  );
}

/** Auto first, greyed out with the reason when the key lacks one of the four; then the key's other models, starred first, searchable. */
function ModelList(props: {
  models: readonly Model[];
  selected: string | null;
  auto: boolean;
  missing: readonly number[];
  onAuto: () => void;
  onPick: (model: Model) => void;
  onBack: (() => void) | null;
}) {
  const { starred, toggle } = useStarredModels();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = starredFirst(
    props.models.filter((model) => !needle || model.name.toLowerCase().includes(needle) || model.id.toLowerCase().includes(needle)),
    starred,
  );
  const firstOther = shown.findIndex((model) => !starred.includes(model.id));
  // Group labels only without a search, and only when there are stars to set apart.
  const grouped = !needle && firstOther !== 0;
  const autoOff = props.missing.length > 0;
  return (
    <div className="flex min-h-0 flex-col px-3 pt-3 pb-3">
      <div className="mb-2 flex shrink-0 items-center gap-1.5">
        {props.onBack ? (
          <button type="button" onClick={props.onBack} aria-label={t.back} className="flex size-7 shrink-0 items-center justify-center rounded-[8px] text-ink transition-[background-color,transform] duration-150 hover:-translate-x-0.5 hover:bg-field focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ChevronLeft className="size-4" />
          </button>
        ) : null}
        <label className="flex min-w-0 flex-1 items-center gap-[7px] rounded-row border border-transparent bg-field px-2.5 py-1.5 transition-colors duration-150 focus-within:border-periwinkle focus-within:bg-canvas">
          <Search aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" />
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} className="w-full bg-transparent text-caption text-ink outline-none placeholder:text-ink-muted" />
        </label>
      </div>
      <ul className="flex max-h-[296px] min-h-0 flex-col gap-0.5 overflow-y-auto pe-0.5" aria-label={t.models}>
        {!needle ? (
          <li>
            <button
              type="button"
              onClick={autoOff ? undefined : props.onAuto}
              aria-disabled={autoOff || undefined}
              aria-pressed={props.auto}
              data-testid="model-picker-auto"
              className={cn(ROW, props.auto && "bg-accent/6", autoOff && "cursor-default hover:bg-transparent active:scale-100")}
            >
              <span aria-hidden="true" className={cn("size-[7px] shrink-0 rounded-full", autoOff ? "bg-ink-muted/40" : "bg-accent")} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={cn("text-[13px] font-semibold", autoOff ? "text-ink-muted" : "text-ink")}>{t.auto}</span>
                <span className={cn("text-[11px] leading-[1.35] font-medium text-ink-muted", !autoOff && "truncate")}>{autoOff ? t.autoOff(missingNames(props.missing)) : t.autoDescription}</span>
              </span>
              <SelectedCheck on={props.auto} />
            </button>
          </li>
        ) : null}
        {!needle && shown.length ? <li aria-hidden="true" className="mx-1.5 my-[5px] h-px bg-line" /> : null}
        {shown.map((model, index) => (
          <ModelGroupRow key={model.id} label={grouped && index === 0 ? t.starred : grouped && index === firstOther ? t.allModels : null}>
            <ModelRow model={model} selected={!props.auto && model.id === props.selected} starred={starred.includes(model.id)} onPick={() => props.onPick(model)} onStar={() => toggle(model.id)} />
          </ModelGroupRow>
        ))}
        {needle && !shown.length ? <li className="px-[9px] py-2 text-caption text-ink-muted">{t.noMatch}</li> : null}
      </ul>
    </div>
  );
}

/** A row with the label of the group it starts, when it starts one. */
function ModelGroupRow(props: { label: string | null; children: ReactNode }) {
  return (
    <>
      {props.label ? <li aria-hidden="true" className={GROUP_LABEL}>{props.label}</li> : null}
      {props.children}
    </>
  );
}

/**
 * The model pill and its picker (design-system/components/ModelPicker, ui-v3 V3-8). With the four Bonzai models on
 * the key the default is "Auto · Executor", and the picker is a four-step slider from Faster to Smarter. The head
 * ("Models →") opens the key's other models; one chosen there takes over the head, and the slider becomes its effort
 * dial with exactly the levels LiteLLM gives it. A model with fewer than two levels shows a line instead. The picker
 * opens on the head; without a model yet, on the list. It opens under the pill, and above it when it doesn't fit below.
 */
export function ModelPicker(props: { models: readonly Model[]; value: ModelChoice | null; onChange: (choice: ModelChoice) => void; disabled?: boolean; testId?: string }) {
  const family = bonzaiModels(props.models);
  const step = family && props.value ? family.findIndex((model) => model.id === props.value?.id) : -1;
  const auto = step >= 0;
  const current = props.models.find((model) => model.id === props.value?.id) ?? null;
  const levels = current && !auto ? dialLevels(current) : [];
  const levelIndex = props.value?.effort ? levels.indexOf(props.value.effort) : -1;
  const level = levels[levelIndex] ?? null;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"head" | "list">("head");
  // Auto goes back to the step it was on, or to Executor.
  const [lastStep, setLastStep] = useState(auto ? step : AUTO_START_STEP);
  // Auto's four are reached through its slider, not the list.
  const others = props.models.filter((model) => !isAutoModel(model.id));
  const name = auto ? t.auto : (current?.name ?? props.value?.id ?? t.models);
  const detail = auto ? (t.steps[step]?.label ?? null) : level ? t.efforts[level].label : null;
  const label = detail ? `${name} · ${detail}` : name;
  const description = auto ? t.steps[step]?.description : level ? t.efforts[level].description : t.noDial;

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setView(props.value ? "head" : "list");
      }}
    >
      <Popover.Trigger
        disabled={props.disabled}
        aria-label={t.pill(label)}
        data-testid={props.testId ?? "composer-model"}
        className="group inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-hairline bg-subtle ps-2.5 pe-[11px] text-label whitespace-nowrap text-ink transition-[background-color,border-color,color] duration-[180ms] hover:border-periwinkle hover:bg-accent/4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 data-[popup-open]:border-accent/26 data-[popup-open]:bg-accent/6 @max-[520px]/wsmain:px-2"
      >
        <span aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-accent" />
        <span className="max-w-40 truncate">{name}</span>
        {detail ? <span className="font-medium text-ink-muted group-data-[popup-open]:text-accent/72 @max-[440px]/wsmain:hidden">· {detail}</span> : null}
        <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-ink-muted transition-transform duration-200 group-data-[popup-open]:rotate-180" />
      </Popover.Trigger>
      <Popover.Portal>
        {/* Under the pill, or above it when it doesn't fit there; never beside it. With room on neither side, it keeps to the window and the list scrolls. */}
        <Popover.Positioner side="bottom" align="end" sideOffset={10} collisionPadding={8} collisionAvoidance={{ fallbackAxisSide: "none" }} className="z-50 outline-none">
          <Popover.Popup
            aria-label={t.models}
            className="flex max-h-[var(--available-height)] w-[304px] max-w-[var(--available-width)] flex-col origin-[var(--transform-origin)] overflow-hidden rounded-[16px] border border-line bg-popover text-ink shadow-float outline-none transition-[opacity,transform] duration-[240ms] ease-panel data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[side=bottom]:data-[starting-style]:-translate-y-2.5 data-[side=top]:data-[starting-style]:translate-y-2.5 motion-reduce:transition-none"
            data-testid="model-picker"
          >
            {view === "head" && props.value ? (
              <div className="px-4 pt-3.5 pb-4">
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="group/head -mx-2 -mt-1 flex w-[calc(100%+16px)] items-center gap-1.5 rounded-[8px] px-2 py-[5px] text-start transition-colors duration-150 hover:bg-field focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex min-w-0 items-baseline gap-[5px] text-[13px] leading-[18px]">
                    <span className="truncate font-bold text-ink">{name}</span>
                    {detail ? <span className="shrink-0 font-medium text-ink-muted">· {detail}</span> : null}
                  </span>
                  <span className="ms-auto inline-flex shrink-0 items-center gap-[3px] text-[11.5px] font-semibold text-ink-kicker group-hover/head:text-accent">
                    {t.models}
                    <ChevronRight aria-hidden="true" className="size-3 transition-transform duration-150 group-hover/head:translate-x-0.5" />
                  </span>
                </button>
                <p className="mt-[7px] min-h-[31px] text-[11px] leading-[1.42] font-medium text-ink-muted">{description}</p>
                {family && auto ? (
                  <StopSlider
                    stops={t.steps.map((entry) => entry.label)}
                    value={step}
                    label={t.slider}
                    axis={[t.faster, t.smarter]}
                    onValue={(next) => {
                      const model = family[next];
                      if (!model) return;
                      setLastStep(next);
                      props.onChange({ id: model.id, effort: null });
                    }}
                  />
                ) : current && levels.length ? (
                  <StopSlider
                    stops={levels.map((entry) => t.efforts[entry].label)}
                    value={Math.max(0, levelIndex)}
                    label={t.effortSlider}
                    axis={[levelLabel(levels[0]), levelLabel(levels.at(-1))]}
                    onValue={(next) => {
                      const effort = levels[next];
                      if (effort) props.onChange({ id: current.id, effort });
                    }}
                  />
                ) : null}
              </div>
            ) : (
              <ModelList
                models={others}
                selected={props.value?.id ?? null}
                auto={auto}
                missing={missingSteps(props.models)}
                onBack={props.value ? () => setView("head") : null}
                onAuto={() => {
                  const model = family?.[lastStep];
                  if (!model) return;
                  props.onChange({ id: model.id, effort: null });
                  setView("head");
                }}
                onPick={(model) => {
                  props.onChange({ id: model.id, effort: model.id === props.value?.id ? props.value.effort : startEffort(model) });
                  setView("head");
                }}
              />
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
