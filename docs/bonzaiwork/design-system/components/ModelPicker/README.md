# ModelPicker

The popover above the model pill: "Auto · Explorer", a one-line description, and a tactile four-stop Faster → Smarter slider; "Models" opens the full list.

## Props
- `model` (default "Auto"), `steps` (default Executor · Analyst · Explorer · Architect, each `{label, desc}`), `value` (step index), `onChange(i, step)`, `onOpenModels`, `axisStart`/`axisEnd`.

## Rules
- Auto is the default pill; specific models and effort levels sit behind one click ("Models →"), never in the bar.
- The track is a periwinkle-bordered pill with a blue fill gradient; the 32px white thumb glows more as the step rises. Arrow keys move one step.
- Opens upward from the pill with the panel spring (`--ease-panel`, 240ms); instant under Reduce Motion.
