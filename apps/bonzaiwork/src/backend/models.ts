import { copy } from "~/copy";

import type { AppStatus, Effort, Model, ModelChoice, Project } from "./types";

/**
 * The models this project can use: every model its key offers (in user mode the person's key). Without a project, the
 * person's key in user mode and every linked key in workspace mode.
 */
export function projectModels(status: AppStatus | undefined, project: Pick<Project, "key"> | null): Model[] {
  if (!status) return [];
  const offered = status.keyMode === "user" ? status.user.models : project?.key.models;
  if (!offered) return status.models;
  const ids = new Set(offered);
  return status.models.filter((model) => ids.has(model.id));
}

/** The four Bonzai models in LiteLLM, from faster to smarter: the steps of Auto (ui-v3 V3-8). */
export const BONZAI_STEPS = ["bonzai-executor", "bonzai-analyst", "bonzai-explorer", "bonzai-architect"] as const;
/** The step Auto starts on: Executor, the fastest. */
export const AUTO_START_STEP = 0;

/** The step of Auto this model id is, or -1. An id may carry a prefix ("litellm/bonzai-explorer"). */
function stepOf(id: string): number {
  return BONZAI_STEPS.findIndex((name) => id === name || id.endsWith(`/${name}`));
}

/** Is this one of Auto's four models? They are reached through Auto's slider, and take no effort level. */
export function isAutoModel(id: string): boolean {
  return stepOf(id) >= 0;
}

/** The key's models for the four Bonzai steps, in order; null unless all four are there, and then there is no Auto. */
export function bonzaiModels(models: readonly Model[]): Model[] | null {
  const found = BONZAI_STEPS.flatMap((_, step) => {
    const model = models.find((candidate) => stepOf(candidate.id) === step);
    return model ? [model] : [];
  });
  return found.length === BONZAI_STEPS.length ? found : null;
}

/** The models to choose from: Auto's four only together. With one of them missing Auto is off, and so are the others. */
export function choosableModels(models: readonly Model[]): Model[] {
  return bonzaiModels(models) ? [...models] : models.filter((model) => !isAutoModel(model.id));
}

/** The steps whose Bonzai model the key lacks, in step order: why Auto is off. */
export function missingSteps(models: readonly Model[]): number[] {
  return BONZAI_STEPS.flatMap((_, step) => (models.some((model) => stepOf(model.id) === step) ? [] : [step]));
}

/** The name a model goes by everywhere: "Auto · Executor" for Auto's four, else LiteLLM's name. */
export function modelDisplayName(id: string, name: string): string {
  const step = copy.ui2.session.model.steps[stepOf(id)];
  return step ? autoName(step.label) : name;
}

export function autoName(stepLabel: string): string {
  return `${copy.ui2.session.model.auto} · ${stepLabel}`;
}

/** The stops of a model's effort dial: none with fewer than two levels (nothing to choose) and for Auto's four. */
export function dialLevels(model: Model): Effort[] {
  return model.efforts.length >= 2 && !isAutoModel(model.id) ? model.efforts : [];
}

/** Where a model's dial starts: Medium, else the middle stop (the faster of two); null without a dial. */
export function startEffort(model: Model): Effort | null {
  const levels = dialLevels(model);
  if (levels.includes("medium")) return "medium";
  return levels[Math.floor((levels.length - 1) / 2)] ?? null;
}

/** A model on the stop its dial starts at. */
export function choiceOf(model: Model): ModelChoice {
  return { id: model.id, effort: startEffort(model) };
}

/**
 * The choice as it holds among these models: null when the model is not offered; a level the model no longer has
 * (or none, for a model with a dial) becomes the stop its dial starts at.
 */
export function fitChoice(models: readonly Model[], choice: ModelChoice | null): ModelChoice | null {
  const model = choice ? models.find((entry) => entry.id === choice.id) : undefined;
  if (!choice || !model) return null;
  return choice.effort && dialLevels(model).includes(choice.effort) ? { id: model.id, effort: choice.effort } : choiceOf(model);
}

/** A model named by id (a routine's, Today's), on the stop its dial starts at; kept as it is when the key lacks it. */
export function choiceForId(models: readonly Model[], id: string): ModelChoice {
  return fitChoice(models, { id, effort: null }) ?? { id, effort: null };
}

/** Auto on its first step, when the key offers the four Bonzai models. */
export function autoChoice(models: readonly Model[]): ModelChoice | null {
  const model = bonzaiModels(models)?.[AUTO_START_STEP];
  return model ? { id: model.id, effort: null } : null;
}

/**
 * The model a new session starts on: the project's own default while its key offers it, else Auto · Executor, else
 * the build's default, else the first model. Without a project: what a new project gets as its default.
 */
export function startModel(status: AppStatus | undefined, project: Pick<Project, "key" | "defaultModel"> | null): ModelChoice | null {
  const models = choosableModels(projectModels(status, project));
  const fallback = models.find((model) => model.id === status?.defaultModel) ?? models[0];
  return fitChoice(models, project?.defaultModel ?? null) ?? autoChoice(models) ?? (fallback ? choiceOf(fallback) : null);
}

/** Starred models first; each group keeps the list's order. */
export function starredFirst(models: readonly Model[], starred: readonly string[]): Model[] {
  return [...models.filter((model) => starred.includes(model.id)), ...models.filter((model) => !starred.includes(model.id))];
}

/**
 * The default the app gave a new project before Auto · Executor was it (until 18 December 2026): Auto · Explorer when
 * the preferred models (or all models, without a preferred list) held the four, else the build's default among them,
 * else the first. A project still on it, or on none, moves to Auto · Executor once (live/index.ts).
 */
export function formerAutomaticModel(status: AppStatus): string | null {
  const pool = status.preferredModels.length ? status.models.filter((model) => status.preferredModels.includes(model.id)) : status.models;
  const explorer = bonzaiModels(pool)?.[2];
  if (explorer) return explorer.id;
  return (pool.find((model) => model.id === status.defaultModel) ?? pool[0])?.id ?? null;
}
