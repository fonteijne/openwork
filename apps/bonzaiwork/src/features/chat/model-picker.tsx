import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Slider } from "@base-ui/react/slider";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";

import { AUTO_START_STEP, bonzaiModels } from "~/backend/models";
import type { Model } from "~/backend/types";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

const t = copy.ui2.session.model;

/** The four steps of Auto, from faster to smarter: a track of dots, the white thumb, the axis under it. */
function StepSlider(props: { step: number; onStep: (step: number) => void }) {
  const last = t.steps.length - 1;
  // The thumb glows more and its blue core grows as the step rises (design-system/components/ModelPicker).
  const intensity = props.step / last;
  return (
    <div className="mt-4 select-none">
      <Slider.Root value={props.step} min={0} max={last} step={1} thumbAlignment="edge" onValueChange={(value) => props.onStep(value)}>
        <Slider.Control className="relative flex h-8 cursor-pointer touch-none items-center">
          <Slider.Track className="relative h-6 w-full overflow-hidden rounded-full border-2 border-periwinkle bg-slider-track">
            <Slider.Indicator className="rounded-full bg-slider-fill transition-[width] duration-[260ms] ease-spring" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-[14px] inset-y-0 flex items-center justify-between">
              {t.steps.map((step, index) => (
                <span key={step.label} className={cn("size-[5px] rounded-full transition-[opacity,transform] duration-200", index === props.step ? "scale-50 opacity-0" : index < props.step ? "bg-white/95" : "bg-accent/28")} />
              ))}
            </span>
          </Slider.Track>
          <Slider.Thumb
            aria-label={t.slider}
            getAriaValueText={(_, value) => t.steps[value]?.label ?? ""}
            className="flex size-8 items-center justify-center rounded-full border border-periwinkle bg-slider-thumb outline-none transition-[left,transform,box-shadow,border-color] duration-[260ms] ease-spring hover:scale-105 hover:border-accent/42 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[dragging]:scale-110 data-[dragging]:border-accent"
            style={{ boxShadow: `0 4px 5px rgba(0, 0, 0, 0.16), 0 4px ${10 + intensity * 10}px rgba(0, 0, 210, ${0.18 + intensity * 0.24})` }}
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-accent transition-[opacity,transform] duration-300" style={{ opacity: 0.18 + intensity * 0.72, transform: `scale(${0.68 + intensity * 0.42})` }} />
          </Slider.Thumb>
        </Slider.Control>
      </Slider.Root>
      <div className="mt-2 flex justify-between text-[11px] font-medium text-ink-muted">
        <span className={cn(props.step === 0 && "font-semibold text-ink")}>{t.faster}</span>
        <span className={cn(props.step === last && "font-semibold text-ink")}>{t.smarter}</span>
      </div>
    </div>
  );
}

/** The key's other models, searchable; Auto first when the key has the four Bonzai models. */
function ModelList(props: { models: readonly Model[]; selected: string | null; auto: boolean; hasAuto: boolean; onAuto: () => void; onPick: (model: string) => void; onBack: (() => void) | null }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = props.models.filter((model) => !needle || model.name.toLowerCase().includes(needle) || model.id.toLowerCase().includes(needle));
  const row = "flex w-full items-center gap-2.5 rounded-row px-[9px] py-2 text-start transition-[background-color,transform] duration-[140ms] hover:bg-field active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div className="px-3 pt-3 pb-3">
      <div className="mb-2 flex items-center gap-1.5">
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
      <ul className="flex max-h-[296px] flex-col gap-0.5 overflow-y-auto pe-0.5" aria-label={t.models}>
        {props.hasAuto && !needle ? (
          <li>
            <button type="button" onClick={props.onAuto} className={cn(row, props.auto && "bg-accent/6")} aria-pressed={props.auto}>
              <span aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-accent" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[13px] font-semibold text-ink">{t.auto}</span>
                <span className="truncate text-[11px] font-medium text-ink-muted">{t.autoDescription}</span>
              </span>
              <Check aria-hidden="true" className={cn("size-3.5 shrink-0 text-accent transition-[opacity,transform] duration-150", props.auto ? "scale-100 opacity-100" : "scale-75 opacity-0")} />
            </button>
          </li>
        ) : null}
        {shown.map((model) => {
          const selected = !props.auto && model.id === props.selected;
          return (
            <li key={model.id}>
              <button type="button" onClick={() => props.onPick(model.id)} className={cn(row, selected && "bg-accent/6")} aria-pressed={selected}>
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{model.name}</span>
                <Check aria-hidden="true" className={cn("size-3.5 shrink-0 text-accent transition-[opacity,transform] duration-150", selected ? "scale-100 opacity-100" : "scale-75 opacity-0")} />
              </button>
            </li>
          );
        })}
        {!shown.length ? <li className="px-[9px] py-2 text-caption text-ink-muted">{t.noMatch}</li> : null}
      </ul>
    </div>
  );
}

/**
 * The model pill of the composer and its picker (design-system/components/ModelPicker, ui-v3 V3-8). With the four
 * Bonzai models on the key the pill says "Auto · Explorer" and the picker is a four-step slider from Faster to
 * Smarter; "Models" opens the key's other models. A model chosen there shows by name and the picker opens on the
 * list. Without the four there is no Auto, only the list. Opens upward from the pill.
 */
export function ModelPicker(props: { models: readonly Model[]; model: string | null; onChange: (model: string) => void; disabled?: boolean }) {
  const family = bonzaiModels(props.models);
  const step = family ? family.findIndex((model) => model.id === props.model) : -1;
  const auto = step >= 0;
  const current = props.models.find((model) => model.id === props.model) ?? null;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"slider" | "list">("slider");
  const label = auto ? `${t.auto} · ${t.steps[step]?.label ?? ""}` : (current?.name ?? t.models);
  // Auto goes back to the step it was on, or to Explorer.
  const [lastStep, setLastStep] = useState(auto ? step : AUTO_START_STEP);
  const others = family ? props.models.filter((model) => !family.includes(model)) : props.models;

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setView(auto ? "slider" : "list");
      }}
    >
      <Popover.Trigger
        disabled={props.disabled}
        aria-label={t.pill(label)}
        data-testid="composer-model"
        className="group inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-hairline bg-subtle ps-2.5 pe-[11px] text-label whitespace-nowrap text-ink transition-[background-color,border-color,color] duration-[180ms] hover:border-periwinkle hover:bg-accent/4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 data-[popup-open]:border-accent/26 data-[popup-open]:bg-accent/6 @max-[520px]/wsmain:px-2"
      >
        <span aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-accent" />
        {auto ? (
          <>
            <span>{t.auto}</span>
            <span className="font-medium text-ink-muted group-data-[popup-open]:text-accent/72 @max-[440px]/wsmain:hidden">· {t.steps[step]?.label}</span>
          </>
        ) : (
          <span className="max-w-40 truncate">{label}</span>
        )}
        <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-ink-muted transition-transform duration-200 group-data-[popup-open]:rotate-180" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="end" sideOffset={10} collisionPadding={8} className="z-50 outline-none">
          <Popover.Popup
            aria-label={t.models}
            className="w-[304px] max-w-[var(--available-width)] origin-[var(--transform-origin)] overflow-hidden rounded-[16px] border border-line bg-popover text-ink shadow-float outline-none transition-[opacity,transform] duration-[240ms] ease-panel data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2.5 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 motion-reduce:transition-none"
            data-testid="model-picker"
          >
            {view === "slider" && family && auto ? (
              <div className="px-4 pt-3.5 pb-4">
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="group/head -mx-2 -mt-1 flex w-[calc(100%+16px)] items-center gap-1.5 rounded-[8px] px-2 py-[5px] text-start transition-colors duration-150 hover:bg-field focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-baseline gap-[5px] text-[13px] leading-[18px]">
                    <span className="font-bold text-ink">{t.auto}</span>
                    <span className="font-medium text-ink-muted">· {t.steps[step]?.label}</span>
                  </span>
                  <span className="ms-auto inline-flex items-center gap-[3px] text-[11.5px] font-semibold text-ink-kicker group-hover/head:text-accent">
                    {t.models}
                    <ChevronRight aria-hidden="true" className="size-3 transition-transform duration-150 group-hover/head:translate-x-0.5" />
                  </span>
                </button>
                <p className="mt-[7px] min-h-[31px] text-[11px] leading-[1.42] font-medium text-ink-muted">{t.steps[step]?.description}</p>
                <StepSlider
                  step={step}
                  onStep={(next) => {
                    const model = family[next];
                    if (!model) return;
                    setLastStep(next);
                    props.onChange(model.id);
                  }}
                />
              </div>
            ) : (
              <ModelList
                models={others}
                selected={props.model}
                auto={auto}
                hasAuto={Boolean(family)}
                onBack={family && auto ? () => setView("slider") : null}
                onAuto={() => {
                  const model = family?.[lastStep];
                  if (!model) return;
                  props.onChange(model.id);
                  setView("slider");
                }}
                onPick={(model) => {
                  props.onChange(model);
                  setOpen(false);
                }}
              />
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
